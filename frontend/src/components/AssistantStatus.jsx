import { motion } from "framer-motion";

const STATUS_CONFIG = {
  idle: { color: "bg-gray-400", label: "Idle", textColor: "text-gray-400" },
  listening: { color: "bg-emerald-500", label: "Listening...", textColor: "text-emerald-400" },
  thinking: { color: "bg-yellow-500", label: "Thinking...", textColor: "text-yellow-400" },
  speaking: { color: "bg-blue-500", label: "Speaking...", textColor: "text-blue-400" },
};

export default function AssistantStatus({ status = "idle" }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.idle;

  return (
    <div className="flex items-center gap-2">
      <motion.span
        className={`h-2.5 w-2.5 rounded-full ${config.color}`}
        animate={
          status !== "idle"
            ? { scale: [1, 1.3, 1], opacity: [1, 0.6, 1] }
            : {}
        }
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      />
      <span className={`text-sm font-medium ${config.textColor}`}>
        {config.label}
      </span>
    </div>
  );
}
