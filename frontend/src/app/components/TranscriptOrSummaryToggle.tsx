import React from "react";

export default function TranscriptOrSummaryToggle({ value, onChange }: { value: "transcript" | "summary"; onChange: (v: "transcript" | "summary") => void }) {
  return (
    <div className="p-1.5 bg-gray-100 dark:bg-gray-800 rounded-xl flex gap-1 mb-6 w-full max-w-md mx-auto">
      <button
        className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all ${value === "transcript" ? "bg-surface-light dark:bg-gray-700 shadow-sm text-primary" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"}`}
        onClick={() => onChange("transcript")}
        type="button"
      >
        <span className="material-symbols-outlined text-lg">graphic_eq</span>
        Transcript
      </button>
      <button
        className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all ${value === "summary" ? "bg-surface-light dark:bg-gray-700 shadow-sm text-primary" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"}`}
        onClick={() => onChange("summary")}
        type="button"
      >
        <span className="material-symbols-outlined text-lg">summarize</span>
        AI Summary
      </button>
    </div>
  );
}
