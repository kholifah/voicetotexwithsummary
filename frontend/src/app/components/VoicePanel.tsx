
"use client";


import { useEffect } from "react";
import { useVoiceEngine } from "@/hooks/useVoiceEngine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dataAccess } from "@/lib/data-access";
import { io, Socket } from "socket.io-client";
import { diffWords } from "diff";
import "@/app/styles/voice.css";
import WaveAnimation from "./WaveAnimation";
import Timer from "./Timer";
import ChatBubble from "./ChatBubble";

type ToastType = "success" | "error" | "info";
type Maybe<T> = T | null;

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_BACKEND_ORIGIN || "http://127.0.0.1:5001";

const LS_LAST_SUMMARY_KEY = "vt2_last_summary";
const AUTO_CLEAR_HL_MS = 8000;

function mdToHtml(text: string) {
  return (text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");
  }

function renderDiff(prev: string, next: string, el: HTMLElement, clearTimerRef: React.MutableRefObject<any>) {
  if (!el) return;
  if ((prev || "") === (next || "")) {
    el.innerHTML = mdToHtml(next || "");
    return;
  }
  // Find unchanged prefix/suffix, highlight only new part
  let start = 0;
  while (start < prev.length && prev[start] === next[start]) start++;
  let endPrev = prev.length - 1;
  let endNext = next.length - 1;
  while (endPrev >= start && endNext >= start && prev[endPrev] === next[endNext]) {
    endPrev--;
    endNext--;
  }
  const prefix = next.slice(0, start);
  const mid = next.slice(start, endNext + 1);
  const suffix = next.slice(endNext + 1);

  // If previous highlight exists, keep it until its timer ends
  // Allow multiple highlights if updates arrive before previous fades
  let html = mdToHtml(prefix);
  if (mid) html += `<span class="hl-add">${mdToHtml(mid)}</span>`;
  html += mdToHtml(suffix);
  el.innerHTML = html;

  // Do NOT clear previous highlights, let CSS animation handle fade
  // No timer to reset innerHTML, so multiple highlights can overlap
}

function replaceSpokenPunctuation(text: string) {
  return (text || "")
    .replace(/\btitik\b/gi, ".")
    .replace(/\bkoma\b/gi, ",")
    .replace(/\btanda tanya\b/gi, "?")
    .replace(/\btanda seru\b/gi, "!")
    .replace(/\btitik dua\b/gi, ":")
    .replace(/\btitik koma\b/gi, ";");
  }

function parseSummary(text: string) {
  const sections = {
    keyPoints: [] as string[],
    decisions: [] as string[],
    actionItems: [] as string[],
  };

  if (!text) return sections;

  // Helper to extract section content
  const extractSection = (startMarker: string, endMarkers: string[]) => {
    const startIndex = text.indexOf(startMarker);
    if (startIndex === -1) return "";
    
    let endIndex = text.length;
    for (const marker of endMarkers) {
      const idx = text.indexOf(marker, startIndex + startMarker.length);
      if (idx !== -1 && idx < endIndex) {
        endIndex = idx;
      }
    }
    
    return text.slice(startIndex + startMarker.length, endIndex).trim();
  };

  // Extract raw text blocks based on backend prompt headers
  const topicsText = extractSection("**Topik Utama:**", ["**Poin Diskusi Penting:**", "**Keputusan yang Diambil:**", "**Rencana Tindak Lanjut (Action Items):**"]);
  const pointsText = extractSection("**Poin Diskusi Penting:**", ["**Keputusan yang Diambil:**", "**Rencana Tindak Lanjut (Action Items):**"]);
  const decisionsText = extractSection("**Keputusan yang Diambil:**", ["**Rencana Tindak Lanjut (Action Items):**"]);
  const actionsText = extractSection("**Rencana Tindak Lanjut (Action Items):**", []);

  // Helper to process lines into array (handling both "- " and "1. " bullets)
  const processLines = (block: string) => {
    return block.split('\n')
      .map(line => line.trim())
      .filter(line => line.startsWith('-') || line.match(/^\d+\./))
      .map(line => line.replace(/^- /, '').replace(/^\d+\. /, '').trim());
  };

  // Map to frontend categories
  sections.keyPoints = [...processLines(topicsText), ...processLines(pointsText)];
  sections.decisions = processLines(decisionsText);
  sections.actionItems = processLines(actionsText);

  // Fallback: if structured parsing fails (e.g. legacy format), try simple regex
  if (sections.keyPoints.length === 0 && sections.decisions.length === 0 && sections.actionItems.length === 0) {
    const legacyKeyPoints = text.match(/- (.*)/g) || [];
    const legacyDecisions = text.match(/\* (.*)/g) || [];
    const legacyActionItems = text.match(/\d+\. (.*)/g) || [];
    
    if (legacyKeyPoints.length > 0 || legacyDecisions.length > 0 || legacyActionItems.length > 0) {
        sections.keyPoints = legacyKeyPoints.map(s => s.replace(/^- /, ""));
        sections.decisions = legacyDecisions.map(s => s.replace(/^\* /, ""));
        sections.actionItems = legacyActionItems.map(s => s.replace(/^\d+\. /, ""));
    }
  }

  return sections;
}

// VoicePanel component - auto-save enabled, no manual save needed
interface VoicePanelProps {}

export default function VoicePanel({}: VoicePanelProps) {
  const defaultEngine = {
    transcript: "",
    isListening: false,
    summaryEditorRef: { current: null },
    startListening: () => {},
    stopListening: () => {},
    saveSummary: () => {},
    toastMessage: "",
    toastType: "info" as ToastType,
    toastVisible: false,
    progressVisible: false,
    progress: 0,
    saving: false,
    onSummaryInput: () => {},
    manualInputRef: { current: null },
    requestSummarize: () => {},
    rawSummary: "",
  };
  const engine = useVoiceEngine() ?? defaultEngine;
  const {
    transcript,
    isListening,
    summaryEditorRef,
    startListening,
    stopListening,
    toastMessage,
    toastType,
    toastVisible,
    progressVisible,
    progress,
    saving,
    onSummaryInput,
    manualInputRef,
    requestSummarize,
    rawSummary,
    setRawSummary, // <-- Tambahkan ini
    saveSummary,
  } = engine;

  // Save functionality enabled
  // Handler to manually trigger summarization
  const handleSummarize = () => {
    if (!transcript || transcript.trim() === "") {
      alert("Tidak ada transkrip untuk diringkas. Mulai berbicara terlebih dahulu.");
      return;
    }
    // 🔥 Bersihkan ringkasan lama sebelum meminta yang baru
    setRawSummary("");
    requestSummarize(transcript, { showUI: true });
  };

  // Split transcript into chat bubbles (doctor speech)
  const doctorBubbles = transcript
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean)
    .map((t) => t.trim());

  // Parse summary using the unified format parser
  const summaryText = rawSummary || summaryEditorRef.current?.textContent || "";
  const { keyPoints, decisions, actionItems } = parseSummary(summaryText);

  // Dummy data for AI responses (replace with real state if available)
  const aiResponses: string[] = [];

  return (
    <div className="w-full max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl border border-border flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-blue-100">
        <div className="flex items-center gap-4">
          {/* Wave Animation */}
          <div className="mr-2"><WaveAnimation active={isListening} /></div>
          {/* Listening... badge */}
          {isListening && (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
              <svg className="mr-1" width="16" height="16" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#60a5fa" /><path d="M9 12l2 2 4-4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              Listening...
            </span>
          )}
        </div>
        {/* Timer */}
        <Timer isActive={isListening} />
      </div>

      {/* Main Content */}
      <div className="flex flex-row divide-x divide-border min-h-[400px]">
        {/* Transcript/Conversation */}
        <div className="flex-1 flex flex-col p-6 overflow-y-auto max-h-[420px] bg-gray-50">
          <div className="mb-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider">Conversation</div>
          <div className="flex flex-col gap-1">
            {/* Doctor chat bubbles */}
            {doctorBubbles.map((text, idx) => (
              <ChatBubble key={idx} text={text} sender="doctor" isLatest={idx === doctorBubbles.length - 1} isTyping={isListening && idx === doctorBubbles.length - 1} />
            ))}
            {/* AI chat bubbles (if any) */}
            {aiResponses.map((text, idx) => (
              <ChatBubble key={"ai-"+idx} text={text} sender="ai" />
            ))}
          </div>
        </div>

        {/* Summary Panel */}
        <div className="w-[340px] flex flex-col p-6 bg-white">
          <div className="mb-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider">Summary</div>

          {/* Hidden div to store full summary text with ref */}
          <div
            ref={summaryEditorRef}
            style={{ display: 'none' }}
            aria-hidden="true"
          />

          <div className="space-y-4">
            {/* Key Points */}
            <div>
              <div className="font-semibold text-sm mb-1">Key Points</div>
              <ul className="list-disc pl-5 text-sm text-gray-700">
                {keyPoints.length > 0 ? keyPoints.map((pt, i) => <li key={i}>{pt}</li>) : <li className="text-muted-foreground">No key points yet.</li>}
              </ul>
            </div>
            {/* Decisions */}
            <div>
              <div className="font-semibold text-sm mb-1">Decisions</div>
              <ul className="list-disc pl-5 text-sm text-gray-700">
                {decisions.length > 0 ? decisions.map((pt, i) => <li key={i}>{pt}</li>) : <li className="text-muted-foreground">No decisions yet.</li>}
              </ul>
            </div>
            {/* Action Items */}
            <div>
              <div className="font-semibold text-sm mb-1">Action Items</div>
              <ul className="list-decimal pl-5 text-sm text-gray-700">
                {actionItems.length > 0 ? actionItems.map((pt, i) => <li key={i}>{pt}</li>) : <li className="text-muted-foreground">No action items yet.</li>}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-50">
        <div className="flex gap-2">
          {!isListening ? (
            <Button variant="default" className="px-6 py-2 text-base" onClick={startListening} disabled={saving}>
              Start Listening
            </Button>
          ) : (
            <Button variant="destructive" className="px-6 py-2 text-base" onClick={stopListening} disabled={saving}>
              Stop
            </Button>
          )}
          <Button
            variant="secondary"
            className="px-6 py-2 text-base"
            onClick={handleSummarize}
            disabled={saving || isListening || !transcript}
          >
            Summarize
          </Button>
        </div>
        <Button 
          variant="outline" 
          className="px-6 py-2 text-base"
          onClick={saveSummary} 
          disabled={saving || !rawSummary}
        >
          {saving ? "Saving..." : "Save Summary"}
        </Button>
      </div>

      {/* Toast */}
      {toastVisible && (
        <div className={`toast show ${toastType}`}>
          {toastMessage}
        </div>
      )}
    </div>
  );
}