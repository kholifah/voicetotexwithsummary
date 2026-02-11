"use client";

import React from "react";
import { cn } from "@/lib/utils";
import ProfileDropdown from "./ProfileDropdown";

export default function Header({ className }: { className?: string }) {
  return (
    <header className={cn("sticky top-0 z-40 bg-white/80 dark:bg-surface-dark/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 px-4 h-16 flex items-center justify-between transition-colors duration-300", className)}>
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <h1 className="text-base font-bold leading-tight tracking-tight text-[#111418] dark:text-white">Live Dashboard</h1>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          <span className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase tracking-tighter">Connected</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button className="p-2 text-gray-500 dark:text-gray-400 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
          <span className="material-symbols-outlined text-2xl">search</span>
        </button>
        <button className="p-2 text-gray-500 dark:text-gray-400 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
          <span className="material-symbols-outlined text-2xl">notifications</span>
        </button>
        <ProfileDropdown />
      </div>
    </header>
  );
}
