import { useState, useRef, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { sendOtp, verifyOtp } from "@/api/otp";
import { X, Shield, Clock, Loader2, CheckCircle, ArrowLeft } from "lucide-react";

const OTP_LENGTH = 6;
const TIMER_SECONDS = 60;
const MAX_RESEND = 3;

export default function OtpVerificationModal({ phone, formData, onSuccess, onClose }) {
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(true);
  const [timer, setTimer] = useState(TIMER_SECONDS);
  const [resendCount, setResendCount] = useState(0);
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const inputRefs = useRef([]);

  const canResend = timer === 0 && resendCount < MAX_RESEND;
  const canVerify = otp.every((d) => d !== "") && !loading && !verified;
  const isLocked = resendCount >= MAX_RESEND && timer === 0;

  // Timer countdown
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timer, resendCount]);

  // Auto-focus first input
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  // Format timer display
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Handle digit change
  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    setError("");
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle backspace
  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Handle paste
  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;

    const newOtp = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i++) {
      newOtp[i] = pasted[i];
    }
    setOtp(newOtp);
    setError("");

    // Focus last filled or next empty
    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  // Send OTP on mount
  useEffect(() => {
    const sendInitialOtp = async () => {
      try {
        setSending(true);
        await sendOtp(formData);
        toast.success("OTP sent to your phone");
      } catch (err) {
        const message = err?.response?.data?.message || err?.message || "Failed to send OTP";
        setError(message);
        toast.error(message);
      } finally {
        setSending(false);
      }
    };
    sendInitialOtp();
  }, []);

  // Resend OTP
  const handleResend = async () => {
    if (!canResend) return;
    try {
      setSending(true);
      setError("");
      setOtp(Array(OTP_LENGTH).fill(""));
      await sendOtp(formData);
      setResendCount((prev) => prev + 1);
      setTimer(TIMER_SECONDS);
      toast.success("OTP resent to your phone");
      inputRefs.current[0]?.focus();
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || "Failed to resend OTP";
      setError(message);
      toast.error(message);
    } finally {
      setSending(false);
    }
  };

  // Verify OTP
  const handleVerify = async () => {
    if (!canVerify) return;
    setLoading(true);
    setError("");
    try {
      const otpString = otp.join("");
      const response = await verifyOtp({ phone, otp: otpString });
      const { user, token } = response.data?.data || {};

      if (!token || !user) {
        throw new Error("Unexpected verification response");
      }

      setVerified(true);
      toast.success("Phone verified! Account created.");

      // Small delay for success animation
      setTimeout(() => {
        onSuccess({ user, token });
      }, 1200);
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || "Verification failed";
      setError(message);
      toast.error(message);
      // Clear OTP on error
      setOtp(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // Mask phone number
  const maskedPhone = phone
    ? phone.slice(0, 5).replace(/[0-9]/g, "X") + phone.slice(5)
    : "XXXXXXXXXX";

  if (verified) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle className="h-8 w-8 text-emerald-600" />
          </div>
          <h2 className="mt-4 font-heading text-2xl font-bold text-gray-900">Verified!</h2>
          <p className="mt-2 text-sm text-gray-500">Your phone number has been verified. Setting up your account...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50">
              <Shield className="h-5 w-5 text-emerald-700" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-gray-900">Verify Mobile Number</h2>
              <p className="text-xs text-gray-500">6-digit OTP sent to your phone</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-gray-100">
            <X className="h-5 w-5 text-gray-400" />
          </button>
        </div>

        <div className="p-6">
          {/* Phone display */}
          <div className="mb-6 text-center">
            <p className="text-sm text-gray-500">We sent a 6-digit OTP to</p>
            <p className="mt-1 font-heading text-lg font-bold text-gray-900">+91 {maskedPhone}</p>
          </div>

          {/* Sending state */}
          {sending && (
            <div className="mb-6 flex flex-col items-center gap-3 rounded-2xl bg-gray-50 p-6">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              <p className="text-sm text-gray-500">Sending OTP...</p>
            </div>
          )}

          {/* OTP Input boxes */}
          {!sending && (
            <div className="mb-6 flex justify-center gap-3">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="tel"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  disabled={verified || isLocked}
                  className={`h-12 w-12 rounded-xl border-2 text-center text-lg font-bold text-gray-900 outline-none transition
                    ${error ? "border-red-300 bg-red-50" : digit ? "border-emerald-400 bg-emerald-50" : "border-gray-200 bg-white focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/30"}
                    disabled:opacity-50`}
                  data-testid={`otp-digit-${index}`}
                />
              ))}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Timer */}
          {!sending && (
            <div className="mb-6 flex items-center justify-center gap-2 text-sm text-gray-500">
              <Clock className="h-4 w-4" />
              {timer > 0 ? (
                <span>OTP expires in <span className="font-semibold text-gray-900">{formatTime(timer)}</span></span>
              ) : (
                <span className="text-orange-600 font-medium">OTP expired</span>
              )}
            </div>
          )}

          {/* Verify button */}
          {!sending && (
            <button
              onClick={handleVerify}
              disabled={!canVerify}
              className="w-full rounded-full bg-emerald-700 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
              data-testid="otp-verify-btn"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
                </span>
              ) : (
                "Verify OTP"
              )}
            </button>
          )}

          {/* Resend + Cancel */}
          <div className="mt-5 flex items-center justify-center gap-4">
            <button
              onClick={handleResend}
              disabled={!canResend}
              className="text-sm font-semibold text-emerald-700 hover:underline disabled:text-gray-400 disabled:no-underline"
              data-testid="otp-resend-btn"
            >
              {resendCount >= MAX_RESEND ? "Max resends reached" : "Resend OTP"}
            </button>
            <span className="text-gray-300">|</span>
            <button
              onClick={onClose}
              className="text-sm font-semibold text-gray-500 hover:text-gray-800"
            >
              Cancel
            </button>
          </div>

          {/* Resend count */}
          {resendCount > 0 && (
            <p className="mt-3 text-center text-xs text-gray-400">
              Resend {resendCount}/{MAX_RESEND}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}