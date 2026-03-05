import React, { useState } from "react";
import StatsCards from "./StatsCards";
import PromoCarousel from "./PromoCarousel";
import RecentSummaries from "./RecentSummaries";
import { Button } from "@/components/ui/button";
import { useListeningSessionContext } from "@/context/ListeningSessionContext";
import { Loader2 } from "lucide-react";

export default function IdleDashboard() {
  const { startListening, resetAtomicSession, isCleaning } = useListeningSessionContext();
  const [showToast, setShowToast] = useState(false);

  const handleStartWithCleanup = async () => {
    try {
      // 1. Jalankan cleanup komprehensif
      await resetAtomicSession();
      
      // 2. Tampilkan toast sukses (simulasi sederhana)
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);

      // 3. Health check AudioContext & WebSocket
      const AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (AudioContext) {
        const ctx = new AudioContext();
        if (ctx.state === 'suspended') await ctx.resume();
        console.log("AudioContext health check: OK");
      }

      // 4. Simulasi pengecekan koneksi backend (Health Check)
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5001'}/test`);
        if (!response.ok) throw new Error("Backend unreachable");
        console.log("Backend health check: OK");
      } catch (e) {
        console.warn("Backend health check failed, but proceeding anyway...");
      }

      // 5. Mulai sesi baru
      startListening();
    } catch (error) {
      console.error("Failed to start session:", error);
      alert("Gagal memulai sesi baru. Silakan coba lagi.");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full relative">
      <StatsCards />
      <PromoCarousel />
      <RecentSummaries />
      
      <Button 
        className="mt-8 px-8 py-6 text-lg font-bold shadow-xl transition-all hover:scale-105 active:scale-95" 
        onClick={handleStartWithCleanup}
        disabled={isCleaning}
      >
        {isCleaning ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Cleaning...
          </>
        ) : (
          "Start Listening"
        )}
      </Button>

      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-green-600 text-white px-6 py-3 rounded-full shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-4">
          History berhasil dibersihkan ✨
        </div>
      )}
    </div>
  );
}
