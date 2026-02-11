import React from "react";

export default function RecentSessionsCarousel({ sessions, onSelect }: { sessions: any[]; onSelect?: (id: string) => void }) {
  // TODO: Map sessions to carousel UI
  return (
    <div className="w-full overflow-x-auto flex gap-4 py-2">
      {sessions.map((s) => (
        <button
          key={s.id}
          className="min-w-[220px] bg-card rounded-lg shadow p-4 flex flex-col gap-2 border border-border hover:bg-muted transition"
          onClick={() => onSelect?.(s.id)}
        >
          <div className="font-semibold text-base line-clamp-1">{s.title}</div>
          <div className="text-xs text-muted-foreground">{s.time}</div>
          <div className="text-sm line-clamp-2 text-muted-foreground">{s.description}</div>
        </button>
      ))}
    </div>
  );
}
