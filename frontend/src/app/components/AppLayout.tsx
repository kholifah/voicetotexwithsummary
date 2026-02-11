import React from "react";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background-light dark:bg-background-dark">
      {children}
    </div>
  );
}
