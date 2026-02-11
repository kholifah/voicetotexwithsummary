export default function RecentSessionsCarousel() {
  // TODO: Replace with props and session data
  return (
    <section className="mt-6 px-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Recent Sessions</h2>
        <a className="text-xs font-semibold text-primary hover:underline" href="#">View All</a>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide -mx-4 px-4">
        <div className="min-w-[150px] bg-white dark:bg-surface-dark p-3.5 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col gap-2 group cursor-pointer hover:border-primary/50 transition-all">
          <div className="flex items-start justify-between">
            <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-lg">person</span>
            </div>
            <span className="text-[10px] font-medium text-gray-400">12m ago</span>
          </div>
          <div>
            <p className="text-sm font-bold text-[#111418] dark:text-white">Patient #9240</p>
            <p className="text-[11px] text-gray-500">14:20 duration</p>
          </div>
        </div>
        {/* Add more session cards here */}
      </div>
    </section>
  );
}
