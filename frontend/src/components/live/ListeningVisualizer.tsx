
import React from "react";

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600).toString().padStart(2, "0");
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export default function ListeningVisualizer({ listening, elapsedTime }: { listening: boolean; elapsedTime: number }) {
  return (
    <div className="bg-white dark:bg-surface-dark rounded-2xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10"></div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 bg-red-500 rounded-full animate-pulse"></div>
          <span className="text-xs font-bold text-gray-400 uppercase tracking-tight">{listening ? "Listening" : "Idle"}</span>
        </div>
        <span className="font-mono text-xs font-bold text-[#111418] dark:text-white bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">{formatTime(elapsedTime)}</span>
      </div>
      <div className="h-12 flex items-end justify-center gap-[4px] px-2">
        {[30,60,90,40,70,100,50,30,80,45,95,55,35,75].map((h,i) => (
          <div key={i} className="w-1.5 bg-primary/80 rounded-full wave-bar" style={{height:`${h}%`,animationDelay:`${0.1*i}s`}}></div>
        ))}
      </div>
    </div>
  );
}
