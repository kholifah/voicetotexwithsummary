
import React, { useState, useEffect } from "react";
import ListeningVisualizer from "./ListeningVisualizer";
import ConversationStream from "./ConversationStream";
import TranscriptOrSummaryToggle from "@/components/TranscriptOrSummaryToggle";
import { Button } from "@/components/ui/button";
import { useListeningSessionContext } from "@/context/ListeningSessionContext";
import { Loader2 } from "lucide-react";

export default function LiveSessionDashboard() {
  const {
    listening,
    isCleaning,
    elapsedTime,
    transcriptMessages,
    liveSummary,
    startListening,
    resetAtomicSession,
    clearSummary,
    pauseListening,
    stopListening,
  } = useListeningSessionContext();
  const [tab, setTab] = useState<"transcript" | "summary">("transcript");

  // Secara otomatis memulai sesi baru dan membersihkan data lama saat komponen dimuat
  useEffect(() => {
    const initSession = async () => {
      // Panggil resetAtomicSession untuk pembersihan menyeluruh
      await resetAtomicSession();
      
      // Panggil startListening untuk mulai baru
      startListening();
      
      console.log("LiveSessionDashboard: Session auto-initialized and cleaned.");
    };

    initSession();
  }, [resetAtomicSession, startListening]);

  if (isCleaning) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium animate-pulse">Initializing clean session...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Indikasi visual bahwa sesi baru telah dimulai */}
      <div className="p-2 bg-green-100 text-green-800 text-sm rounded-md text-center">
        New session started. Ready to listen.
      </div>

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
              {listening ? (
                <p>{liveSummary || <span className="text-gray-400">Summary will update here in real time...</span>}</p>
              ) : (
                <p><span className="text-gray-400">Session is paused or stopped. Start a new session to see the summary.</span></p>
              )}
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
