"use client";


import React from "react";
import { cn } from "@/lib/utils";
import ProfileDropdown from "./ProfileDropdown";
import Link from "next/link";
import { Home, History, Settings } from "lucide-react";

export default function Sidebar({ className }: { className?: string }) {
  return (
    <aside className={cn("w-20 sm:w-64 flex-shrink-0 bg-white dark:bg-surface-dark border-r border-gray-200 dark:border-gray-800 flex flex-col h-screen sticky top-0 z-50", className)}>
      <div className="h-16 flex items-center px-4 sm:px-6 border-b border-gray-100 dark:border-gray-800">
        <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-white shrink-0">
          <span className="material-symbols-outlined text-xl font-bold">clinical_notes</span>
        </div>
        <span className="ml-3 font-bold text-lg hidden sm:block tracking-tight">Neurabot</span>
      </div>
      <nav className="flex-1 py-6 px-3 space-y-2">
        <Link href="/dashboard" className="flex items-center gap-3 p-3 rounded-xl bg-primary/10 text-primary transition-colors">
          <Home className="w-5 h-5" />
          <span className="text-sm font-semibold hidden sm:block">Dashboard</span>
        </Link>
        <Link href="/history" className="flex items-center gap-3 p-3 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group">
          <History className="w-5 h-5 group-hover:text-primary" />
          <span className="text-sm font-medium hidden sm:block group-hover:text-gray-900 dark:group-hover:text-white">History</span>
        </Link>
        <Link href="/settings" className="flex items-center gap-3 p-3 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group">
          <Settings className="w-5 h-5 group-hover:text-primary" />
          <span className="text-sm font-medium hidden sm:block group-hover:text-gray-900 dark:group-hover:text-white">Settings</span>
        </Link>
      </nav>
      <div className="p-4 border-t border-gray-100 dark:border-gray-800">
        <ProfileDropdown />
      </div>
    </aside>
  );
}
