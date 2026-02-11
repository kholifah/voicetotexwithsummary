
import React, { useState } from "react";
import ListeningVisualizer from "./ListeningVisualizer";
import ConversationStream from "./ConversationStream";
import TranscriptOrSummaryToggle from "@/components/TranscriptOrSummaryToggle";
import { Button } from "@/components/ui/button";
import { useListeningSessionContext } from "@/context/ListeningSessionContext";

// This context/hook would be provided by VoicePanel or similar logic
// For now, we use placeholder state for transcript/summary
// In the next step, this will be connected to VoicePanel logic


export default function LiveSessionDashboard() {
  const {
    listening,
    elapsedTime,
    transcriptMessages,
    liveSummary,
    pauseListening,
    stopListening,
  } = useListeningSessionContext();
  const [tab, setTab] = useState<"transcript" | "summary">("transcript");

  return (
    <div className="flex flex-col gap-6">
      {/* Top: Listening visualizer, badge, timer */}
      <ListeningVisualizer listening={listening} elapsedTime={elapsedTime} />

      {/* Tabs: Transcript / AI Summary */}
      <TranscriptOrSummaryToggle value={tab} onChange={setTab} />

      {/* Main content: transcript chat or summary */}
      <div className="min-h-[220px]">
        {tab === "transcript" ? (
          <ConversationStream transcriptMessages={transcriptMessages} />
        ) : (
          <div className="bg-white dark:bg-surface-dark rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-sm">
            <h3 className="text-xs font-bold text-primary mb-2">AI Summary</h3>
            <div className="prose dark:prose-invert text-sm">
              <p>{liveSummary || <span className="text-gray-400">Summary will update here in real time...</span>}</p>
            </div>
          </div>
        )}
      </div>

      {/* Pause/Stop controls (bottom bar) */}
      <div className="fixed bottom-0 left-0 w-full bg-white/90 dark:bg-surface-dark/90 border-t border-gray-200 dark:border-gray-700 z-30 flex justify-center py-4 gap-4 shadow-lg">
        <Button variant="secondary" className="px-6" onClick={pauseListening}>Pause</Button>
        <Button variant="destructive" className="px-6" onClick={stopListening}>Stop</Button>
      </div>
    </div>
  );
}
