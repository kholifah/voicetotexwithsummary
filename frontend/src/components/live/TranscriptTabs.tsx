export default function TranscriptTabs() {
  // TODO: Replace with shadcn/ui Tabs and transcript/summary state
  return (
    <div className="px-4 mt-4">
      <div className="p-1 bg-gray-200/50 dark:bg-gray-800 rounded-xl flex gap-1 mb-6 border border-gray-200 dark:border-gray-700">
        <button className="flex-1 py-2 rounded-lg bg-white dark:bg-gray-700 shadow-sm text-xs font-bold text-primary transition-all flex items-center justify-center gap-2">
          <span className="material-symbols-outlined text-base">graphic_eq</span>
          Transcript
        </button>
        <button className="flex-1 py-2 rounded-lg text-xs font-bold text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-all flex items-center justify-center gap-2">
          <span className="material-symbols-outlined text-base">summarize</span>
          AI Summary
        </button>
      </div>
    </div>
  );
}
