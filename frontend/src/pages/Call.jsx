import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, PhoneOff, Mic, MicOff } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { useConversation } from "@/hooks/useConversation";
import AssistantStatus from "@/components/AssistantStatus";

const AGENT_AVATAR = "/ai-agent.png";

export default function Call() {
  const { user } = useAuth();
  const [phase, setPhase] = useState("ringing");
  const [timer, setTimer] = useState(10);
  const intervalRef = useRef(null);
  const videoRef = useRef(null);
  const chatEndRef = useRef(null);
  const conversation = useConversation(user);

  // Ringing countdown
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setPhase("active");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  // Start conversation when phase becomes active
  useEffect(() => {
    if (phase === "active") {
      conversation.startConversation();
    }
  }, [phase]);

  // Cleanup on unmount
  useEffect(() => {
    return () => conversation.cleanup();
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [conversation.messages]);

  // Video sync: play while AI speaks, pause when not
  useEffect(() => {
    if (!videoRef.current) return;
    if (conversation.status === "speaking") {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [conversation.status]);

  const endCall = () => {
    clearInterval(intervalRef.current);
    conversation.endConversation();
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    window.history.back();
  };

  const lastAssistantMsg = [...conversation.messages]
    .reverse()
    .find((m) => m.from === "assistant");

  return (
    <div className="min-h-screen bg-[#0a0f1a]" data-testid="call-page">
      <Navbar />
      <section className="mx-auto flex max-w-5xl flex-col items-center px-5 py-10 lg:px-8 lg:py-14">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-1 text-sm text-gray-400 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        {/* Ringing Phase */}
        {phase === "ringing" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-8"
          >
            <div className="relative">
              <img
                src={AGENT_AVATAR}
                alt="AI Agent"
                className="h-32 w-32 rounded-full object-cover ring-4 ring-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.4)]"
              />
              <span className="absolute inset-0 rounded-full border-4 border-emerald-400 animate-ping opacity-30" />
              <span
                className="absolute inset-0 rounded-full border-2 border-emerald-300 animate-pulse opacity-50"
                style={{ animationDelay: "0.5s" }}
              />
            </div>

            <div className="text-center">
              <h2 className="text-3xl font-bold text-white">
                Calling AI Agent...
              </h2>
              <p className="mt-3 text-gray-400">
                Connecting you with our housing expert
              </p>
            </div>

            <div className="text-6xl font-mono font-bold text-emerald-400 tabular-nums">
              {timer}s
            </div>

            <div className="flex gap-1.5">
              {[...Array(3)].map((_, i) => (
                <span
                  key={i}
                  className="h-3 w-3 rounded-full bg-emerald-400 animate-bounce"
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </div>

            <button
              onClick={endCall}
              className="mt-4 flex items-center gap-2 rounded-full bg-red-600 px-10 py-3.5 text-sm font-semibold text-white hover:bg-red-700 transition shadow-lg shadow-red-600/30"
            >
              <PhoneOff className="h-4 w-4" /> End Call
            </button>
          </motion.div>
        )}

        {/* Active Conversation Phase */}
        {phase === "active" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex w-full flex-col items-center gap-6"
          >
            {/* Status Bar */}
            <div className="flex items-center gap-4">
              <AssistantStatus status={conversation.status} />
            </div>

            {/* Avatar + Video */}
            <div className="relative">
              <video
                ref={videoRef}
                src="/call.mp4"
                className={`h-48 w-48 rounded-full object-cover shadow-2xl transition-all duration-300 ${
                  conversation.status === "speaking"
                    ? "ring-4 ring-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.4)]"
                    : "ring-2 ring-gray-600 opacity-70"
                }`}
                loop
                muted
              />
              {/* Pulse rings when speaking */}
              {conversation.status === "speaking" && (
                <>
                  <span className="absolute inset-0 rounded-full border-2 border-emerald-400 animate-ping opacity-20" />
                  <span className="absolute inset-0 rounded-full border border-emerald-300 animate-pulse opacity-10" />
                </>
              )}
            </div>

            {/* Current AI speech text */}
            <AnimatePresence mode="wait">
              {lastAssistantMsg && (
                <motion.div
                  key={lastAssistantMsg.time}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="max-w-lg rounded-2xl bg-white/5 px-6 py-4 text-center backdrop-blur-sm"
                >
                  <p className="text-sm leading-relaxed text-gray-200">
                    {lastAssistantMsg.text}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* User transcript */}
            {conversation.userText && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 text-emerald-400"
              >
                <Mic className="h-3.5 w-3.5 animate-pulse" />
                <span className="text-xs italic">{conversation.userText}</span>
              </motion.div>
            )}

            {/* Mic indicator */}
            <div className="flex items-center gap-3">
              {conversation.status === "listening" ? (
                <div className="flex items-center gap-2 rounded-full bg-emerald-600/20 px-5 py-2.5">
                  <Mic className="h-5 w-5 text-emerald-400 animate-pulse" />
                  <span className="text-sm font-medium text-emerald-400">
                    Listening...
                  </span>
                </div>
              ) : conversation.status === "thinking" ? (
                <div className="flex items-center gap-2 rounded-full bg-yellow-600/20 px-5 py-2.5">
                  <span className="text-sm font-medium text-yellow-400">
                    Processing...
                  </span>
                </div>
              ) : conversation.status === "speaking" ? (
                <div className="flex items-center gap-2 rounded-full bg-blue-600/20 px-5 py-2.5">
                  <span className="text-sm font-medium text-blue-400">
                    AI is speaking...
                  </span>
                </div>
              ) : null}
            </div>

            {/* End Call */}
            <button
              onClick={endCall}
              className="mt-2 flex items-center gap-2 rounded-full bg-red-600 px-10 py-3.5 text-sm font-semibold text-white hover:bg-red-700 transition shadow-lg shadow-red-600/30"
            >
              <PhoneOff className="h-4 w-4" /> End Call
            </button>
          </motion.div>
        )}
      </section>
    </div>
  );
}
