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
  stopListening: () => void;
  pauseListening: () => void;
  addDoctorText: (text: string) => void;
  addAIText: (text: string) => void;
  updateSummary: (text: string) => void;
}

const ListeningSessionContext = createContext<ListeningSessionContextType | undefined>(undefined);

export const ListeningSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [listening, setListening] = useState(false);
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
    setElapsedTime(0);
    setTranscriptMessages([]);
    setLiveSummary("");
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

  const updateSummary = useCallback((text: string) => {
    setLiveSummary(text);
  }, []);

  return (
    <ListeningSessionContext.Provider
      value={{
        listening,
        elapsedTime,
        transcriptMessages,
        liveSummary,
        startListening,
        stopListening,
        pauseListening,
        addDoctorText,
        addAIText,
        updateSummary,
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
