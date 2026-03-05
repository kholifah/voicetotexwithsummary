"use client";
import { useEffect, useRef, useState } from "react";
import { dataAccess, handleDataAccessError } from "@/lib/data-access";
import { io, Socket } from "socket.io-client";

type ToastType = "success" | "error" | "info";
type Maybe<T> = T | null;

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_BACKEND_ORIGIN || "http://127.0.0.1:5001";

const LS_TRANSCRIPT_KEY = "vt2_transcript";
const LS_LAST_SUMMARY_KEY = "vt2_last_summary";
const AUTO_CLEAR_HL_MS = 2500;

/** Escape minimal untuk HTML */
function escapeHtml(s: string) {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Bold/italic + newline ke HTML sederhana */
function mdToHtml(text: string) {
  let s = escapeHtml(text || "");
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*(.+?)\*/g, "<em>$1</em>");
  s = s.replace(/\n/g, "<br>");
  return s;
}

/** Diff highlight sederhana */
function renderDiff(
  prev: string,
  next: string,
  el: HTMLElement,
  clearTimerRef: React.MutableRefObject<any>
) {
  if (!el) return;
  if ((prev || "") === (next || "")) {
    el.innerHTML = mdToHtml(next || "");
    return;
  }
  const minLen = Math.min(prev.length, next.length);
  let start = 0;
  while (start < minLen && prev[start] === next[start]) start++;
  let endPrev = prev.length - 1;
  let endNext = next.length - 1;
  while (endPrev >= start && endNext >= start && prev[endPrev] === next[endNext]) {
    endPrev--;
    endNext--;
  }
  const prefix = next.slice(0, start);
  const mid = next.slice(start, endNext + 1);
  const suffix = next.slice(endNext + 1);

  el.innerHTML =
    mdToHtml(prefix) + `<span class="hl-add">${mdToHtml(mid)}</span>` + mdToHtml(suffix);

  if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
  clearTimerRef.current = setTimeout(() => {
    el.innerHTML = mdToHtml(next || "");
    clearTimerRef.current = null;
  }, AUTO_CLEAR_HL_MS);
}

function calculateReadingTime(text: string) {
  const wordCount = (text || "").split(/\s+/).filter(Boolean).length;
  return Math.ceil(wordCount / 200);
}

export function useVoiceEngine() {
  // ====== Refs & State ======
  const socketRef = useRef<Maybe<Socket>>(null);
  const recognitionRef = useRef<any>(null);

  // UI elements yang akan kamu pasang dari VoicePanel
  const summaryEditorRef = useRef<HTMLDivElement>(null);
  const manualInputRef = useRef<HTMLInputElement>(null);

  const lastFinalSummaryRef = useRef<string>("");
  const clearHlTimerRef = useRef<any>(null);

  const manualStopRef = useRef<boolean>(false);
  const fullTranscriptRef = useRef<string>("");

  // Auto-summarize is disabled - only manual summarization via button
  const autoSummarizeEnabledRef = useRef<boolean>(false);
  const autoSummarizeTimerRef = useRef<any>(null);

  const firstTokenTimerRef = useRef<any>(null);
  const gotFirstTokenRef = useRef<boolean>(false);

  const progressIntervalRef = useRef<any>(null);

  const summarizeInFlightRef = useRef<boolean>(false);

  // Prefer per-user/local mode saved at login/register (localStorage) before using backend default
  const currentModeRef = useRef<string>(
    (() => {
      try {
        const lsMode = localStorage.getItem("summaryMode");
        if (lsMode) return lsMode;
      } catch {}
      return "patologi";
    })()
  );
  const lastEmitRef = useRef<number>(0);
  const MIN_SUMMARY_INTERVAL = 700; // ms

  // Public states
  const [transcript, setTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);

  const [timestamp, setTimestamp] = useState("");
  const [charCount, setCharCount] = useState("");

  const [connLabel, setConnLabel] = useState("🔴 Terputus");
  const [connColor, setConnColor] = useState("#dc3545");

  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<ToastType>("success");
  const [toastVisible, setToastVisible] = useState(false);

  const [progressVisible, setProgressVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const [saving, setSaving] = useState(false);
  const [rawSummary, setRawSummary] = useState("");

  // ====== Toast helpers ======
  function showToast(message: string, type: ToastType = "success") {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  }

  // ====== Progress helpers ======
  function showProgress() {
    setProgressVisible(true);
    setProgress(0);
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }
    progressIntervalRef.current = setInterval(() => {
      setProgress((p) => {
        const next = p + Math.random() * 15;
        return next > 90 ? 90 : next;
      });
    }, 200);
  }
  function hideProgress() {
    setProgressVisible(false);
    setProgress(0);
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  }
  function completeProgress() {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setProgress(100);
    setTimeout(() => hideProgress(), 500);
  }

  // ====== Count helpers ======
  function updateCountDisplay(text: string) {
    if (!text) {
      setCharCount("");
      return;
    }
    const wordCount = (text || "").split(/\s+/).filter(Boolean).length;
    const readingTime = calculateReadingTime(text);
    setCharCount(`${text.length} karakter, ${wordCount} kata, ~${readingTime} menit baca`);
  }

  // ====== Punctuation replacement ======
  function replaceSpokenPunctuation(text: string) {
    return (text || "")
      .replace(/\btitik\b/gi, ".")
      .replace(/\bkoma\b/gi, ",")
      .replace(/\btanda tanya\b/gi, "?")
      .replace(/\btanda seru\b/gi, "!")
      .replace(/\btitik dua\b/gi, ":")
      .replace(/\btitik koma\b/gi, ";")
      .replace(/\btanda petik\b/gi, '"')
      .replace(/\btanda kurung\b/gi, "(");
  }

  // ====== Socket.IO setup (DINONAKTIFKAN) ======
  useEffect(() => {
    // const socket = io(SOCKET_URL, {
    //   transports: ["websocket", "polling"],
    //   timeout: 8000,
    // });
    // socketRef.current = socket;
    // socket.on("connect", () => {
    //   console.log("[Socket] ✅ Connected - ID:", socket.id);
    //   setConnLabel("🟢 Terhubung");
    //   setConnColor("#28a745");
    //   summarizeInFlightRef.current = false;
    // });
    // socket.on("disconnect", () => {
    //   setConnLabel("🔴 Terputus");
    //   setConnColor("#dc3545");
    //   summarizeInFlightRef.current = false;
    // });
    // socket.on("connect_error", (err) => {
    //   console.error("socket connect_error:", err);
    //   setConnLabel("🟡 Error");
    //   setConnColor("#ffc107");
    //   summarizeInFlightRef.current = false;
    // });
    // socket.on("summary_stream", (data: any) => {
    //   console.log("[Socket] 📨 summary_stream received:", {
    //     hasToken: !!data?.token,
    //     hasFinal: !!data?.final,
    //     hasEnd: !!data?.end,
    //     hasError: !!data?.error,
    //     tokenLength: data?.token?.length,
    //     finalLength: data?.final?.length
    //   });
    //   if (data && data.error) {
    //     summarizeInFlightRef.current = false;
    //     showToast(data.message || data.error, "error");
    //     hideProgress();
    //     return;
    //   }
    //   if (data && data.token) {
    //     const prev = lastFinalSummaryRef.current || "";
    //     const next = (prev + data.token).trim();
    //     const el = summaryEditorRef.current!;
    //     try {
    //       renderDiff(prev, next, el, clearHlTimerRef);
    //       void el.offsetWidth;
    //       el.classList.add("hl-anim");
    //     } catch (e) {
    //       console.error("renderDiff error (token) → fallback:", e);
    //       el.innerHTML = mdToHtml(next);
    //     }
    //     lastFinalSummaryRef.current = next;
    //     setRawSummary(next);
    //     updateCountDisplay(next);
    //     if (!gotFirstTokenRef.current) {
    //       gotFirstTokenRef.current = true;
    //       if (firstTokenTimerRef.current) {
    //         clearTimeout(firstTokenTimerRef.current);
    //         firstTokenTimerRef.current = null;
    //       }
    //     }
    //     setTimeout(() => {
    //       el.classList.remove("hl-anim");
    //     }, 1200);
    //   }
    //   if (data && data.final) {
    //     const prev = lastFinalSummaryRef.current || "";
    //     const next = (data.final || "").trim();
    //     const el = summaryEditorRef.current!;
    //     try {
    //       renderDiff(prev, next, el, clearHlTimerRef);
    //       void el.offsetWidth;
    //       el.classList.add("hl-anim");
    //     } catch (e) {
    //       console.error("renderDiff error → fallback:", e);
    //       el.innerHTML = mdToHtml(next);
    //     }
    //     lastFinalSummaryRef.current = next;
    //     setRawSummary(next);
    //     updateCountDisplay(next);
    //     setTimeout(() => {
    //       el.classList.remove("hl-anim");
    //     }, 1200);
    //   }
    //   if (data && data.end) {
    //     setTimestamp(new Date().toLocaleString());
    //     summarizeInFlightRef.current = false;
    //     completeProgress();
    //     showToast("Ringkasan final diperbarui", "success");
    //     try {
    //       localStorage.setItem(LS_LAST_SUMMARY_KEY, lastFinalSummaryRef.current);
    //       setRawSummary(lastFinalSummaryRef.current);
    //     } catch {}
    //   }
    // });
    // return () => {
    //   try {
    //     socket.removeAllListeners();
    //     socket.disconnect();
    //   } catch {}
    // };
  }, []);

  // ====== Ambil mode ringkasan ======
  useEffect(() => {
    // Only query backend if there's no per-user local choice
    (async () => {
      try {
        const hasLocal = (() => {
          try { if (localStorage.getItem("summaryMode")) return true; } catch {}
          return false;
        })();
        if (hasLocal) return;

        try {
          const j = await dataAccess.api.get<{ mode: string }>('/get_summary_mode');
          if (j && j.mode) currentModeRef.current = j.mode;
        } catch (e) {
          // ignore
        }
      } catch (e) {
        // ignore
      }
    })();
  }, []);

  // ====== SpeechRecognition setup ======
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SR: any =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert("Browser Anda tidak mendukung Web Speech API. Silakan gunakan Google Chrome.");
      return;
    }

    const recognition = new SR();
    recognition.lang = "id-ID";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        let chunk = event.results[i][0].transcript || "";
        chunk = replaceSpokenPunctuation(chunk);
        if (event.results[i].isFinal) {
          fullTranscriptRef.current += chunk + " ";
        } else {
          interim += chunk;
        }
      }
      const merged = fullTranscriptRef.current + interim;
      setTranscript(merged);
      try {
        localStorage.setItem(LS_TRANSCRIPT_KEY, merged);
      } catch {}
    };

    recognition.onstart = () => {
      setIsListening(true);
      // JANGAN reset editor/timestamp/charCount (agar ringkasan tak hilang saat auto-restart)
      try {
        const cached = localStorage.getItem(LS_TRANSCRIPT_KEY);
        if (cached) {
          fullTranscriptRef.current = cached;
          setTranscript(cached);
        }
      } catch {}
    };

    recognition.onend = () => {
      setIsListening(false);
      if (!manualStopRef.current) {
        try {
          recognition.start();
        } catch {}
      }
    };

    recognition.onerror = (event: any) => {
      console.error("SpeechRecognition error:", event);
      showToast(`Gagal memulai/berjalan: ${event.error}`, "error");
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.stop();
      } catch {}
    };
  }, []);

  // ====== Restore transcript & last summary di awal ======
  useEffect(() => {
    try {
      const cached = localStorage.getItem(LS_TRANSCRIPT_KEY);
      if (cached) {
        fullTranscriptRef.current = cached;
        setTranscript(cached);
      }
    } catch {}

    try {
      const last = localStorage.getItem(LS_LAST_SUMMARY_KEY);
      if (last && summaryEditorRef.current) {
        summaryEditorRef.current.innerHTML = mdToHtml(last);
        lastFinalSummaryRef.current = last;
        setRawSummary(last);
        updateCountDisplay(last);
      }
    } catch {}
  }, []);

  // ====== Backend health (opsional) ======
  useEffect(() => {
    dataAccess.api.get('/test')
      .then(() => {
        setConnLabel("🟢 Terhubung");
        setConnColor("#28a745");
      })
      .catch(() => {
        setConnLabel("🔴 Terputus");
        setConnColor("#dc3545");
      });
  }, []);

  // ====== Summarize request & scheduling ======
  function requestSummarize(text: string, opts: { showUI?: boolean } = {}) {
    const { showUI = true } = opts;
    console.log("[requestSummarize] Called with:", { textLength: text?.length, showUI });

    if (!text || text.trim() === "") {
      console.warn("[requestSummarize] No text provided, skipping");
      return;
    }

    // Throttle rapid requests
    const now = Date.now();
    if (now - (lastEmitRef.current || 0) < MIN_SUMMARY_INTERVAL) {
      console.warn("[requestSummarize] Throttled, too soon since last request");
      return;
    }
    lastEmitRef.current = now;

    // If a previous stream is running, stop it before starting a new one
    if (summarizeInFlightRef.current) {
      console.log("[requestSummarize] Stopping previous stream");
      try {
        socketRef.current?.emit("stop_stream");
      } catch {}
      summarizeInFlightRef.current = false;
    }

    summarizeInFlightRef.current = true;

    if (showUI) {
      const el = summaryEditorRef.current;
      if (el) el.innerText = "Memproses ringkasan...";
      setCharCount("Memproses...");
      showProgress();
      if (el) el.classList.add("loading");
    }

    gotFirstTokenRef.current = false;
    if (firstTokenTimerRef.current) {
      clearTimeout(firstTokenTimerRef.current);
      firstTokenTimerRef.current = null;
    }

    console.log("[requestSummarize] Emitting summarize_stream via socket");
    console.log("[requestSummarize] Socket status:", {
      connected: socketRef.current?.connected,
      id: socketRef.current?.id,
      textLength: text?.length,
      mode: currentModeRef.current
    });
    
    try {
      if (socketRef.current?.connected) {
        socketRef.current.emit("summarize_stream", {
          text,
          mode: currentModeRef.current,
        });
        console.log("[requestSummarize] ✅ summarize_stream emitted successfully");
      } else {
        console.warn("[requestSummarize] ❌ Socket not connected, skipping emit");
      }
    } catch (e) {
      console.error("[requestSummarize] ❌ Socket emit error:", e);
    }

    // watchdog: 3 detik tanpa token → fallback HTTP
    firstTokenTimerRef.current = setTimeout(() => {
      if (!gotFirstTokenRef.current && summarizeInFlightRef.current) {
        try {
          socketRef.current?.emit("stop_stream");
        } catch {}
        summarizeInFlightRef.current = false;

        dataAccess.api.post('/summarize', { 
          text, 
          mode: currentModeRef.current 
        })
          .then(async (data: any) => {
            const prev = lastFinalSummaryRef.current || "";
            const next = (data.summary || "").trim();
            const el = summaryEditorRef.current!;
            try {
              renderDiff(prev, next, el, clearHlTimerRef);
            } catch (e) {
              console.error("renderDiff error (HTTP) → fallback:", e);
              el.innerHTML = mdToHtml(next);
            }
            lastFinalSummaryRef.current = next;
            setRawSummary(next);
            updateCountDisplay(next);
            setTimestamp(new Date().toLocaleString());
            showToast("Ringkasan diperbarui (HTTP)", "success");
            try {
              localStorage.setItem(LS_LAST_SUMMARY_KEY, lastFinalSummaryRef.current);
              setRawSummary(lastFinalSummaryRef.current);
            } catch {}
          })
          .catch((err) => {
            console.error("HTTP summarize error:", err);
            showToast(`Gagal fallback HTTP: ${err.message}`, "error");
          })
          .finally(() => {
            completeProgress();
          });
      }
    }, 3000);
  }

  // ====== Public handlers untuk UI ======
  function startListening() {
    // 🧨 Comprehensive Atomic Cleanup
    console.log("[useVoiceEngine] Performing comprehensive cleanup...");

    // 1. Reset state & refs
    setTranscript("");
    fullTranscriptRef.current = "";
    lastFinalSummaryRef.current = "";
    setRawSummary(""); // 🔥 Clear summary state immediately
    gotFirstTokenRef.current = false;
    summarizeInFlightRef.current = false;

    // 2. Clear UI elements
    const el = summaryEditorRef.current;
    if (el) el.innerHTML = "";
    setTimestamp("");
    setCharCount("");

    // 3. Clear Storage
    try {
      localStorage.removeItem(LS_TRANSCRIPT_KEY);
      localStorage.removeItem(LS_LAST_SUMMARY_KEY);
      sessionStorage.clear();
    } catch (e) {
      console.error("Failed to clear storage:", e);
    }

    // 4. Reset Timers
    if (autoSummarizeTimerRef.current) clearTimeout(autoSummarizeTimerRef.current);
    if (firstTokenTimerRef.current) clearTimeout(firstTokenTimerRef.current);
    if (clearHlTimerRef.current) clearTimeout(clearHlTimerRef.current);

    manualStopRef.current = false;

    try {
      // 5. Start speech recognition
      recognitionRef.current?.start();
      showToast("Sesi baru dimulai. History dibersihkan.", "success");
    } catch (err: any) {
      console.error("Failed to start recognition:", err);
      showToast("Tidak bisa mulai: izin mikrofon diblokir atau sudah berjalan.", "error");
      setIsListening(false);
    }
  }

  function stopListening() {
    manualStopRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch {}
    try {
      socketRef.current?.emit("stop_stream");
    } catch {}
    summarizeInFlightRef.current = false;
    hideProgress();
  }

  function addManualTranscript() {
    const el = manualInputRef.current;
    if (!el) return;
    const text = el.value.trim();
    if (!text) return;
    fullTranscriptRef.current += text + " ";
    const merged = fullTranscriptRef.current;
    setTranscript(merged);
    try {
      localStorage.setItem(LS_TRANSCRIPT_KEY, merged);
    } catch {}
    el.value = "";
  }

  async function saveSummary() {
    // Priority 1: Use lastFinalSummaryRef (source of truth)
    let text = (lastFinalSummaryRef.current || "").trim();

    // Priority 2: Try to get from editor element if ref is empty
    if (!text) {
      const el = summaryEditorRef.current;
      text = (el?.textContent || el?.innerText || "").trim();
    }

    console.log("[saveSummary] Debug:", {
      fromRef: lastFinalSummaryRef.current,
      fromElement: summaryEditorRef.current?.textContent,
      finalText: text,
      textLength: text.length
    });

    if (!text) {
      showToast("Ringkasan kosong — tidak ada yang disimpan.", "error");
      return;
    }

    setSaving(true);
    try {
      const user = await dataAccess.supabase.auth.getUser();
      console.log("[saveSummary] User check:", { user, hasId: !!user?.id });

      if (!user?.id) {
        showToast("Harap login untuk menyimpan ringkasan.", "error");
        setSaving(false);
        return;
      }

      const payload = {
        user_id: user.id,
        original_text: (fullTranscriptRef.current || text).trim() || text,
        summary_result: text,
        mode_used: currentModeRef.current || null,
        metadata: {
          saved_at: new Date().toISOString(),
          transcript_length: (fullTranscriptRef.current || "").length,
          summary_length: text.length,
        },
      } as any;

      console.log("[saveSummary] Saving payload:", payload);
      await dataAccess.supabase.db.insert('histories', payload);

      try { localStorage.setItem(LS_LAST_SUMMARY_KEY, text); } catch {}
      showToast("Ringkasan tersimpan ke History", "success");
      setSaving(false);
      // setTimeout(() => { window.location.href = "/history"; }, 300);
      // Instead, call callback to refresh dashboard (handled in VoicePanel)
    } catch (err) {
      console.error("Save request error:", err);
      showToast("Gagal koneksi ke server — coba lagi.", "error");
      setSaving(false);
    }
  }

  function onSummaryInput() {
    const el = summaryEditorRef.current;
    const txt = (el?.textContent || "").trim();
    updateCountDisplay(txt);
  }

  // Defensive: always return object shape
  return {
    summaryEditorRef: summaryEditorRef || { current: null },
    manualInputRef: manualInputRef || { current: null },
    transcript: transcript || "",
    isListening: isListening || false,
    timestamp: timestamp || "",
    charCount: charCount || "",
    connLabel: connLabel || "",
    connColor: connColor || "",
    toastMessage: toastMessage || "",
    toastType: toastType || "info",
    toastVisible: toastVisible || false,
    progressVisible: progressVisible || false,
    progress: progress || 0,
    saving: saving || false,
    startListening: startListening || (() => {}),
    stopListening: stopListening || (() => {}),
    addManualTranscript: addManualTranscript || (() => {}),
    saveSummary: saveSummary || (() => {}),
    onSummaryInput: onSummaryInput || (() => {}),
    requestSummarize: requestSummarize || (() => {}),
    rawSummary: rawSummary || "",
    setRawSummary: setRawSummary || (() => {}),
  };
}
