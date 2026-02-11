import { TranscriptMessage } from "@/context/ListeningSessionContext";

export default function ConversationStream({ transcriptMessages }: { transcriptMessages: TranscriptMessage[] }) {
  return (
    <div className="space-y-4 px-4">
      {transcriptMessages.length === 0 && (
        <div className="text-center text-gray-400 text-sm mt-8">No transcript yet. Start speaking to see messages here.</div>
      )}
      {transcriptMessages.map((msg, i) =>
        msg.role === "doctor" ? (
          <div className="flex gap-3" key={i}>
            <div className="flex-shrink-0 mt-1">
              <div className="h-8 w-8 rounded-full bg-blue-50 dark:bg-blue-900/30 text-primary flex items-center justify-center border border-blue-100 dark:border-blue-800">
                <span className="material-symbols-outlined text-sm font-bold">medical_services</span>
              </div>
            </div>
            <div className="flex-1 bg-white dark:bg-surface-dark p-3.5 rounded-2xl rounded-tl-none border border-gray-100 dark:border-gray-700 shadow-sm">
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-[11px] font-bold text-gray-900 dark:text-white">Dr. Smith</span>
                {/* Optionally, format timestamp */}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                {msg.text}
                {/* Optionally, show typing animation for last doctor bubble */}
                {i === transcriptMessages.length - 1 && (
                  <span className="inline-block w-1 h-5 bg-primary align-middle ml-1 animate-pulse rounded-full"></span>
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex gap-3 flex-row-reverse" key={i}>
            <div className="flex-shrink-0 mt-1">
              <div className="h-8 w-8 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center border border-indigo-100 dark:border-indigo-800">
                <span className="material-symbols-outlined text-sm font-bold">auto_awesome</span>
              </div>
            </div>
            <div className="flex-1 bg-primary/5 dark:bg-primary/20 p-3.5 rounded-2xl rounded-tr-none border border-primary/10">
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-[11px] font-bold text-primary dark:text-blue-300">Neurabot AI</span>
              </div>
              <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed font-medium">
                {msg.text}
              </p>
            </div>
          </div>
        )
      )}
    </div>
  );
}
