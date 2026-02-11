import React from "react";

export default function AppHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="w-full flex items-center justify-between px-6 py-4 bg-background border-b border-border shadow-sm">
      <div className="flex items-center gap-3">
        <img src="/logo_neurabot.jpg" alt="Neurabot Logo" className="w-10 h-10 rounded-lg" />
        <span className="font-extrabold text-lg tracking-tight">Neurabot</span>
      </div>
      {children}
    </header>
  );
}
