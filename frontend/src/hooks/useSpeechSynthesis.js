import { useCallback, useRef, useState } from "react";

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentText, setCurrentText] = useState("");
  const utteranceRef = useRef(null);
  const onEndRef = useRef(null);
  const timeoutRef = useRef(null);

  const getFemaleVoice = useCallback(() => {
    const voices = window.speechSynthesis.getVoices();
    const preferred = [
      "Google UK English Female",
      "Google US English",
      "Microsoft Zira",
      "Microsoft Hazel",
      "Samantha",
      "Victoria",
      "Karen",
      "Moira",
    ];
    for (const name of preferred) {
      const found = voices.find(
        (v) => v.name.includes(name) && v.lang.startsWith("en")
      );
      if (found) return found;
    }
    return voices.find((v) => v.lang.startsWith("en")) || voices[0];
  }, []);

  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    utteranceRef.current = null;
  }, []);

  const handleEnd = useCallback(() => {
    cleanup();
    setIsSpeaking(false);
    setCurrentText("");
    if (onEndRef.current) onEndRef.current();
  }, [cleanup]);

  const speak = useCallback(
    (text, options = {}) => {
      if (!window.speechSynthesis) {
        console.warn("[Speech] Not supported");
        handleEnd();
        return;
      }

      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      cleanup();

      if (!text || !text.trim()) {
        handleEnd();
        return;
      }

      // Clean text for speech - remove special chars that might cause issues
      const cleanText = text.replace(/[*#`\-\[\]]/g, " ").replace(/\s+/g, " ").trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.voice = getFemaleVoice();
      utterance.rate = 1.0;
      utterance.pitch = 1.1;
      utterance.volume = 1.0;
      utterance.lang = "en-IN";

      let hasEnded = false;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setCurrentText(cleanText);
        // Safety timeout - if speech doesn't end in 30 seconds, force end
        timeoutRef.current = setTimeout(() => {
          console.warn("[Speech] Timeout - forcing end");
          window.speechSynthesis.cancel();
          if (!hasEnded) {
            hasEnded = true;
            handleEnd();
          }
        }, 30000);
      };

      utterance.onend = () => {
        if (!hasEnded) {
          hasEnded = true;
          handleEnd();
        }
      };

      utterance.onerror = (event) => {
        console.error("[Speech] Error:", event.error);
        if (!hasEnded) {
          hasEnded = true;
          handleEnd();
        }
      };

      utteranceRef.current = utterance;

      // Chrome bug: speech sometimes doesn't start. Workaround: resume periodically
      const resumeInterval = setInterval(() => {
        if (window.speechSynthesis && !window.speechSynthesis.speaking) {
          // Speech might have stalled
        }
        if (!window.speechSynthesis || !utteranceRef.current) {
          clearInterval(resumeInterval);
        }
      }, 500);

      try {
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error("[Speech] Speak failed:", err);
        clearInterval(resumeInterval);
        handleEnd();
      }
    },
    [getFemaleVoice, handleEnd, cleanup]
  );

  const stop = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    cleanup();
    setIsSpeaking(false);
    setCurrentText("");
  }, [cleanup]);

  const setOnEnd = useCallback((cb) => {
    onEndRef.current = cb;
  }, []);

  return {
    isSpeaking,
    currentText,
    speak,
    stop,
    setOnEnd,
    isSupported: typeof window !== "undefined" && "speechSynthesis" in window,
  };
}
