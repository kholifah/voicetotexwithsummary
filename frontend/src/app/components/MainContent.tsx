import React from "react";

export default function MainContent({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex-1 flex flex-col items-center px-4 py-8 max-w-2xl w-full mx-auto">
      {children}
    </main>
  );
}
