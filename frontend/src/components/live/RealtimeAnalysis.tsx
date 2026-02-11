export default function RealtimeAnalysis() {
  // TODO: Replace with real-time analysis skeleton and shimmer
  return (
    <div className="mt-4 pt-6 border-t border-dashed border-gray-300 dark:border-gray-700 px-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-primary">
          <span className="material-symbols-outlined text-lg animate-[spin_4s_linear_infinite]">settings</span>
          <h3 className="text-[11px] font-bold uppercase tracking-widest">Real-time Analysis</h3>
        </div>
        <button className="text-[10px] font-bold bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 px-3 py-1.5 rounded-lg text-gray-500 hover:text-primary transition-colors uppercase">Open Full Report</button>
      </div>
      <div className="bg-white dark:bg-surface-dark rounded-2xl p-4 border border-gray-100 dark:border-gray-700 shadow-sm relative overflow-hidden">
        <div className="absolute inset-0 -translate-x-full shimmer-animation bg-gradient-to-r from-transparent via-white/40 dark:via-gray-700/10 to-transparent z-10"></div>
        <div className="space-y-4">
          <div>
            <div className="h-3 w-32 bg-gray-100 dark:bg-gray-700 rounded mb-2"></div>
            <div className="space-y-2">
              <div className="h-2 w-full bg-gray-50 dark:bg-gray-800/50 rounded"></div>
              <div className="h-2 w-5/6 bg-gray-50 dark:bg-gray-800/50 rounded"></div>
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-7 w-20 bg-blue-50 dark:bg-blue-900/20 rounded-full"></div>
            <div className="h-7 w-24 bg-blue-50 dark:bg-blue-900/20 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
