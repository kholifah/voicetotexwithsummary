
import Sidebar from "./Sidebar";
import Header from "./Header";
import { ReactNode } from "react";
import { ListeningSessionProvider } from "@/context/ListeningSessionContext";
import VoicePanel from "@/components/VoicePanel";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <ListeningSessionProvider>
      <VoicePanel />
      <div className="min-h-screen flex bg-background-light dark:bg-background-dark font-display text-[#111418] dark:text-gray-100 min-h-screen flex overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
          <Header />
          <main className="flex-1 overflow-y-auto pb-32">{children}</main>
        </div>
      </div>
    </ListeningSessionProvider>
  );
}
