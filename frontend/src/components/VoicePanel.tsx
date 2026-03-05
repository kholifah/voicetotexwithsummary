
"use client";

// Helper to convert spoken punctuation to symbols
function replaceSpokenPunctuation(text: string) {
       return (text || "")
	       .replace(/\btitik\b/gi, ".")
	       .replace(/\bkoma\b/gi, ",")
	       .replace(/\btanda tanya\b/gi, "?")
	       .replace(/\btanda seru\b/gi, "!")
	       .replace(/\btitik dua\b/gi, ":")
	       .replace(/\btitik koma\b/gi, ";");
}

// #voicepanel.tsx

import { useRef, useEffect } from "react";
import { useListeningSessionContext } from "@/context/ListeningSessionContext";


type Maybe<T> = T | null;


const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_BACKEND_ORIGIN || "http://127.0.0.1:5001";

export default function VoicePanel() {
	const { startListening, stopListening, addDoctorText, addAIText, updateSummary } = useListeningSessionContext();
	const socketRef = useRef<Maybe<any>>(null);
	const recognitionRef = useRef<any>(null);
	const fullTranscriptRef = useRef<string>("");

	// Listen for atomic cleanup events
	useEffect(() => {
		const handleCleanup = () => {
			console.log("[VoicePanel] 🧨 Performing comprehensive cleanup...");
			
			// (1) Stop recognition
			if (recognitionRef.current) {
				try {
					recognitionRef.current.onend = null; // Prevent auto-restart
					recognitionRef.current.stop();
				} catch (e) {
					console.error("Failed to stop recognition:", e);
				}
			}

			// (2) Reset local state & transcript
			fullTranscriptRef.current = "";

			// (3) Reset Socket stream if active
			if (socketRef.current) {
				try {
					socketRef.current.emit("stop_stream");
				} catch (e) {
					console.error("Failed to emit stop_stream:", e);
				}
			}
		};

		window.addEventListener("vt2_cleanup_session", handleCleanup);
		return () => window.removeEventListener("vt2_cleanup_session", handleCleanup);
	}, []);

	// Only logic: wire up speech-to-text, AI, summary, and listening state to context
	useEffect(() => {
		// SpeechRecognition setup
		const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
		if (SpeechRecognition) {
			const recognition = new SpeechRecognition();
			recognition.lang = "id-ID";
			recognition.continuous = true;
			recognition.interimResults = true;
			recognition.onresult = (event: any) => {
				let interim = "";
				for (let i = event.resultIndex; i < event.results.length; ++i) {
					const chunk = event.results[i][0].transcript || "";
					if (event.results[i].isFinal) {
						fullTranscriptRef.current += chunk + " ";
						addDoctorText(fullTranscriptRef.current.trim());
					} else {
						interim += chunk;
					}
				}
				// Optionally, show interim transcript as typing...
			};
			recognition.onstart = () => startListening();
			recognition.onend = () => stopListening();
			recognition.onerror = (e: any) => {
				stopListening();
			};
			recognitionRef.current = recognition;
		} else {
			alert("Browser Anda tidak mendukung Web Speech API. Coba gunakan Google Chrome.");
		}
		// TODO: Setup socket connection and wire up addAIText, updateSummary as needed
		// Example: socketRef.current.on('ai_response', (text) => addAIText(text));
		// Example: socketRef.current.on('summary', (text) => updateSummary(text));
		return () => { if (socketRef.current) socketRef.current.disconnect(); };
	}, [addDoctorText, startListening, stopListening, addAIText, updateSummary]);

	// No UI, logic only
	return null;
}

