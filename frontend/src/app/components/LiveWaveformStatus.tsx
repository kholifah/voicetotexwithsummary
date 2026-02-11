import React from "react";

export default function LiveWaveformStatus({ listening }: { listening: boolean }) {
  // TODO: Replace with actual waveform/animation if available
  return (
    <div className="flex items-center gap-2">
      <span className={`inline-block w-2 h-2 rounded-full ${listening ? "bg-green-500" : "bg-gray-400"}`}></span>
      <span className="text-sm font-medium">{listening ? "Merekam..." : "Tidak aktif"}</span>
    </div>
  );
}
