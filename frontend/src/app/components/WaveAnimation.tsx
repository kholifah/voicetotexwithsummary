import React from "react";

export default function WaveAnimation({ active = true }: { active?: boolean }) {
  return (
    <div className="flex items-end gap-1 h-6">
      {[...Array(5)].map((_, i) => (
        <span
          key={i}
          className={`block w-1 rounded bg-blue-400 transition-all duration-300 ${active ? `animate-wave${i+1}` : "h-2"}`}
          style={{ animationPlayState: active ? "running" : "paused" }}
        />
      ))}
      <style jsx>{`
        @keyframes wave1 { 0%,100%{height:8px;} 50%{height:24px;} }
        @keyframes wave2 { 0%,100%{height:16px;} 50%{height:32px;} }
        @keyframes wave3 { 0%,100%{height:24px;} 50%{height:40px;} }
        @keyframes wave4 { 0%,100%{height:16px;} 50%{height:32px;} }
        @keyframes wave5 { 0%,100%{height:8px;} 50%{height:24px;} }
        .animate-wave1 { animation: wave1 1.2s infinite; }
        .animate-wave2 { animation: wave2 1.2s infinite 0.1s; }
        .animate-wave3 { animation: wave3 1.2s infinite 0.2s; }
        .animate-wave4 { animation: wave4 1.2s infinite 0.3s; }
        .animate-wave5 { animation: wave5 1.2s infinite 0.4s; }
      `}</style>
    </div>
  );
}
