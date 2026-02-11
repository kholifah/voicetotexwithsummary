import { useState, useCallback } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

export function useListeningSession() {
  const [listening, setListening] = useState(false);
  const [micSessions, setMicSessions] = useState(0);

  const toggleListening = useCallback(async () => {
    const newListeningState = !listening;
    setListening(newListeningState);
    if (newListeningState) {
      const newCount = micSessions + 1;
      setMicSessions(newCount);
      // persist to Supabase user metadata
      const { data: { session } } = await supabaseBrowser.auth.getSession();
      if (session) {
        await supabaseBrowser.auth.updateUser({
          data: { ...session.user.user_metadata, mic_sessions: newCount },
        });
      }
    }
  }, [listening, micSessions]);

  return { listening, toggleListening, micSessions };
}
