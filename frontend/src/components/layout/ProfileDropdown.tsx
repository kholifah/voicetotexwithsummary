"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ProfileDropdown() {
  const [open, setOpen] = useState(false);
  // TODO: Replace with real user data
  const username = "Dr. Smith";
  const avatar = "https://lh3.googleusercontent.com/aida-public/AB6AXuARzqMwHy4srG92XR3mVyyaKXsORuoK8zHknwQIIUKp6XTSl_JVsN-mDXHksQfnx7QoAqn7MWJuKGSJhUhUAWEpRBnvISG3VAzhhOSjyJQ_sH00VNel7pG3QFuIW_KJtQ1mmNpoiMWGZ4oLE66tNIZEn27n2QFYO-RBGL1GCOe2w5y8g9K3k9mntsjcyej_jc8n79nFKU9DO79dTbYtw_z8WPSPvxbz6zexZFj6AH2B3SM7KyYlON4kVFVgMc28MEb-3XFApZ3qRDtv";
  const role = "Pathologist";

  return (
    <div className="relative">
      <div
        className="flex items-center gap-3 cursor-pointer"
        onClick={() => setOpen((v) => !v)}
      >
        <div
          className="h-10 w-10 rounded-full bg-cover bg-center border border-gray-200"
          style={{ backgroundImage: `url('${avatar}')` }}
        ></div>
        <div className="hidden sm:block overflow-hidden">
          <p className="text-xs font-bold truncate">{username}</p>
          <p className="text-[10px] text-gray-400">{role}</p>
        </div>
      </div>
      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-surface-dark border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50">
          <div className="px-4 py-2 text-xs font-bold text-gray-700 dark:text-gray-200">{username}</div>
          <div className="px-4 py-1 text-[10px] text-gray-400">{role}</div>
          <hr className="my-2 border-gray-200 dark:border-gray-700" />
          <Button variant="ghost" className="w-full text-left px-4 py-2 text-sm" onClick={() => alert("Profile")}>Profile</Button>
          <Button variant="ghost" className="w-full text-left px-4 py-2 text-sm" onClick={() => alert("Settings")}>Settings</Button>
          <Button variant="destructive" className="w-full text-left px-4 py-2 text-sm" onClick={() => alert("Logout")}>Logout</Button>
        </div>
      )}
    </div>
  );
}