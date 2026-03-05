import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from "react";

export type TranscriptMessage = {
  role: "doctor" | "ai";
  text: string;
  timestamp?: number;
};

interface ListeningSessionContextType {
  listening: boolean;
  elapsedTime: number;
  transcriptMessages: TranscriptMessage[];
  liveSummary: string;
  startListening: () => void;
  resetAtomicSession: () => Promise<void>;
  stopListening: () => void;
  pauseListening: () => void;
  isCleaning: boolean;
  addDoctorText: (text: string) => void;
  addAIText: (text: string) => void;
  updateSummary: (text: string) => void;
  clearSummary: () => void;
}

const ListeningSessionContext = createContext<ListeningSessionContextType | undefined>(undefined);

export const ListeningSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [listening, setListening] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [transcriptMessages, setTranscriptMessages] = useState<TranscriptMessage[]>([]);
  const [liveSummary, setLiveSummary] = useState("");
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer logic
  useEffect(() => {
    if (listening) {
      timerRef.current = setInterval(() => {
        setElapsedTime((t) => t + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [listening]);

  const startListening = useCallback(() => {
    setListening(true);
  }, []);

  const resetAtomicSession = useCallback(async () => {
    setIsCleaning(true);
    try {
      // (1) Simulasi proses cleanup atomik (<300ms)
      await new Promise((resolve) => setTimeout(resolve, 250));

      // (2) Reset State Context
      setListening(false);
      setElapsedTime(0);
      setTranscriptMessages([]);
      setLiveSummary("");

      // (3) Bersihkan localStorage/sessionStorage
      localStorage.removeItem("vt2_transcript");
      localStorage.removeItem("vt2_last_summary");
      sessionStorage.clear();

      // (4) Emit event khusus jika perlu agar VoicePanel menangkap sinyal cleanup
      window.dispatchEvent(new CustomEvent("vt2_cleanup_session"));

      console.log("Atomic session cleanup completed.");
    } catch (error) {
      console.error("Cleanup failed:", error);
      throw error;
    } finally {
      setIsCleaning(false);
    }
  }, []);

  const stopListening = useCallback(() => {
    setListening(false);
    setElapsedTime(0);
    setTranscriptMessages([]);
    setLiveSummary("");
  }, []);

  const pauseListening = useCallback(() => {
    setListening(false);
  }, []);

  const addDoctorText = useCallback((text: string) => {
    setTranscriptMessages((msgs) => [
      ...msgs,
      { role: "doctor", text, timestamp: Date.now() },
    ]);
  }, []);

  const addAIText = useCallback((text: string) => {
    setTranscriptMessages((msgs) => [
      ...msgs,
      { role: "ai", text, timestamp: Date.now() },
    ]);
  }, []);

  const clearSummary = useCallback(() => {
    setLiveSummary("");
  }, []);

  const updateSummary = useCallback((text: string) => {
    setLiveSummary(text);
  }, []);

  return (
    <ListeningSessionContext.Provider
      value={{
        listening,
        isCleaning,
        elapsedTime,
        transcriptMessages,
        liveSummary,
        startListening,
        resetAtomicSession,
        stopListening,
        pauseListening,
        addDoctorText,
        addAIText,
        updateSummary,
        clearSummary,
      }}
    >
      {children}
    </ListeningSessionContext.Provider>
  );
};

export function useListeningSessionContext() {
  const ctx = useContext(ListeningSessionContext);
  if (!ctx) throw new Error("useListeningSessionContext must be used within ListeningSessionProvider");
  return ctx;
}
