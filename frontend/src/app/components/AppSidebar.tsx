import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export default function AppSidebar() {
  return (
    <aside className="flex flex-col w-20 sm:w-64 h-screen bg-white dark:bg-surface-dark border-r border-gray-200 dark:border-gray-800 sticky top-0 z-50">
      <div className="h-16 flex items-center px-4 sm:px-6 border-b border-gray-100 dark:border-gray-800">
        <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center text-white shrink-0">
          <span className="material-symbols-outlined text-xl font-bold">clinical_notes</span>
        </div>
        <span className="ml-3 font-bold text-lg hidden sm:block tracking-tight">Neurabot</span>
      </div>
      <nav className="flex-1 py-6 px-3 space-y-2">
        <Link href="/dashboard" className="flex items-center gap-3 p-3 rounded-xl bg-primary/10 text-primary transition-colors">
          <span className="material-symbols-outlined">dashboard</span>
          <span className="text-sm font-semibold hidden sm:block">Dashboard</span>
        </Link>
        <Link href="/history" className="flex items-center gap-3 p-3 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group">
          <span className="material-symbols-outlined group-hover:text-primary">history</span>
          <span className="text-sm font-medium hidden sm:block group-hover:text-gray-900 dark:group-hover:text-white">History</span>
        </Link>
        <Link href="/settings" className="flex items-center gap-3 p-3 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group">
          <span className="material-symbols-outlined group-hover:text-primary">settings</span>
          <span className="text-sm font-medium hidden sm:block group-hover:text-gray-900 dark:group-hover:text-white">Settings</span>
        </Link>
      </nav>
      <Separator className="my-2" />
      <div className="p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-cover bg-center border border-gray-200" style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuARzqMwHy4srG92XR3mVyyaKXsORuoK8zHknwQIIUKp6XTSl_JVsN-mDXHksQfnx7QoAqn7MWJuKGSJhUhUAWEpRBnvISG3VAzhhOSjyJQ_sH00VNel7pG3QFuIW_KJtQ1mmNpoiMWGZ4oLE66tNIZEn27n2QFYO-RBGL1GCOe2w5y8g9K3k9mntsjcyej_jc8n79nFKU9DO79dTbYtw_z8WPSPvxbz6zexZFj6AH2B3SM7KyYlON4kVFVgMc28MEb-3XFApZ3qRDtv')"}} />
        <div className="hidden sm:block overflow-hidden">
          <p className="text-xs font-bold truncate">Dr. Smith</p>
          <p className="text-[10px] text-gray-400">Pathologist</p>
        </div>
      </div>
    </aside>
  );
}
