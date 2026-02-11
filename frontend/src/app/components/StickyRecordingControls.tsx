import React from "react";
import { Button } from "@/components/ui/button";

export default function StickyRecordingControls({ listening, onToggle, disabled }: { listening: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <div className="fixed bottom-0 left-0 w-full flex justify-center z-50 pointer-events-none">
      <div className="pointer-events-auto bg-background border-t border-border shadow-lg rounded-t-lg px-6 py-4 flex gap-4 items-center max-w-lg w-full">
        <Button
          variant={listening ? "secondary" : "default"}
          aria-pressed={listening}
          onClick={onToggle}
          disabled={disabled}
          className={listening ? "bg-muted text-muted-foreground" : ""}
        >
          <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-2" aria-hidden />
          <span>{listening ? "Stop Recording" : "Start Recording"}</span>
        </Button>
      </div>
    </div>
  );
}
