import { useCallback, useRef, useState } from "react";

const SpeechRecognition = typeof window !== "undefined"
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : null;

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const onResultRef = useRef(null);
  const onEndRef = useRef(null);
  const restartTimeoutRef = useRef(null);

  const cleanup = useCallback(() => {
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      recognitionRef.current = null;
    }
  }, []);

  const startListening = useCallback((options = {}) => {
    if (!SpeechRecognition) {
      setError("Speech recognition not supported in this browser.");
      return;
    }
    if (recognitionRef.current) return;

    const { onResult, onEnd } = options;
    onResultRef.current = onResult;
    onEndRef.current = onEnd;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-IN";
    recognition.maxAlternatives = 1;

    let finalTranscript = "";

    recognition.onresult = (event) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          final += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }
      if (final) {
        finalTranscript = final.trim();
        setTranscript(finalTranscript);
        setInterimTranscript("");
        if (onResultRef.current) onResultRef.current(finalTranscript);
      } else {
        setInterimTranscript(interim);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      console.error("Speech recognition error:", event.error);
      setError(event.error);
    };

    recognition.onend = () => {
      if (onEndRef.current) onEndRef.current();
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    setTranscript("");
    setInterimTranscript("");
    setError(null);

    try {
      recognition.start();
    } catch {}
  }, []);

  const stopListening = useCallback(() => {
    cleanup();
    setIsListening(false);
  }, [cleanup]);

  const resetTranscript = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    resetTranscript,
    isSupported: !!SpeechRecognition,
  };
}
