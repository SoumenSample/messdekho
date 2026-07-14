import { useCallback, useRef, useState } from "react";
import { useSpeechRecognition } from "./useSpeechRecognition";
import { useSpeechSynthesis } from "./useSpeechSynthesis";
import { getVoiceResponse, cancelPendingRequest, generateGreeting } from "@/services/aiVoiceService";

export function useConversation(user) {
  const [status, setStatus] = useState("idle");
  const [messages, setMessages] = useState([]);
  const [userText, setUserText] = useState("");
  const isInitializedRef = useRef(false);
  const isEndingRef = useRef(false);
  const speakingTimeoutRef = useRef(null);

  const speechRecognition = useSpeechRecognition();
  const speechSynthesis = useSpeechSynthesis();

  const addMessage = useCallback((from, text) => {
    setMessages((prev) => [...prev, { from, text, time: Date.now() }]);
  }, []);

  // Start listening after AI finishes speaking
  const startListeningAfterSpeech = useCallback(() => {
    if (isEndingRef.current) return;
    setStatus("listening");
    speechRecognition.startListening({
      onResult: onSpeechResult,
      onEnd: onSpeechEnd,
    });
  }, []);

  const processUserMessage = useCallback(
    async (text) => {
      if (!text || !text.trim()) return;

      addMessage("user", text.trim());
      setUserText("");
      setStatus("thinking");

      speechRecognition.stopListening();

      const history = messages.map((m) => ({
        from: m.from === "user" ? "user" : "model",
        text: m.text,
      }));

      const response = await getVoiceResponse(text.trim(), history);

      if (!response || isEndingRef.current) return;

      addMessage("assistant", response);
      setStatus("speaking");

      // Set a fallback timeout - if speech doesn't end in 20 seconds, force restart
      if (speakingTimeoutRef.current) clearTimeout(speakingTimeoutRef.current);
      speakingTimeoutRef.current = setTimeout(() => {
        console.warn("[Conversation] Speech timeout - restarting listening");
        startListeningAfterSpeech();
      }, 20000);

      speechSynthesis.speak(response);
    },
    [addMessage, messages, speechRecognition, speechSynthesis, startListeningAfterSpeech]
  );

  const onSpeechResult = useCallback(
    (text) => {
      setUserText(text);
      processUserMessage(text);
    },
    [processUserMessage]
  );

  const onSpeechEnd = useCallback(() => {
    if (isEndingRef.current) return;
    if (status !== "speaking" && status !== "thinking") {
      speechRecognition.startListening({
        onResult: onSpeechResult,
        onEnd: onSpeechEnd,
      });
    }
  }, [status, speechRecognition, onSpeechResult]);

  speechSynthesis.setOnEnd(() => {
    if (isEndingRef.current) return;
    // Clear the fallback timeout
    if (speakingTimeoutRef.current) {
      clearTimeout(speakingTimeoutRef.current);
      speakingTimeoutRef.current = null;
    }
    startListeningAfterSpeech();
  });

  const startConversation = useCallback(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;
    isEndingRef.current = false;

    const hour = new Date().getHours();
    const userName = user?.name?.split(" ")[0] || null;
    const greeting = generateGreeting(userName, hour);

    addMessage("assistant", greeting);
    setStatus("speaking");

    speechSynthesis.speak(greeting);
  }, [user, addMessage, speechSynthesis]);

  const endConversation = useCallback(() => {
    isEndingRef.current = true;
    isInitializedRef.current = false;

    if (speakingTimeoutRef.current) {
      clearTimeout(speakingTimeoutRef.current);
      speakingTimeoutRef.current = null;
    }

    cancelPendingRequest();
    speechRecognition.stopListening();
    speechSynthesis.stop();
    setStatus("idle");
    setUserText("");
  }, [speechRecognition, speechSynthesis]);

  const cleanup = useCallback(() => {
    endConversation();
  }, [endConversation]);

  return {
    status,
    messages,
    userText,
    startConversation,
    endConversation,
    cleanup,
  };
}
