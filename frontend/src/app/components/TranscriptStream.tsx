import React from "react";

export default function TranscriptStream({ transcript }: { transcript: string }) {
  return (
    <div className="bg-muted rounded-lg p-4 min-h-[80px] font-mono text-base whitespace-pre-wrap">
      {transcript || <span className="text-muted-foreground">Belum ada transkrip...</span>}
    </div>
  );
}
