import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { paymentService } from "@/services/paymentService";
import { X, CreditCard, Wallet, CheckCircle, Clock, IndianRupee, Loader2 } from "lucide-react";

const COUNTDOWN_SECONDS = 30;

const QR_IMAGE = "/qr.jpeg";

export default function PaymentModal({ booking, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [paymentType, setPaymentType] = useState(null);
  const [phase, setPhase] = useState("select"); // select | qr | processing | success
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [result, setResult] = useState(null);
  const countdownRef = useRef(null);

  const monthlyRent = booking?.monthlyRent || booking?.pg?.price || 0;
  const deposit = booking?.refundableDeposit || 1000;
  const totalMonths = booking?.totalMonths || Math.max(1, Math.ceil(((new Date(booking?.checkOutDate) - new Date(booking?.checkInDate)) / (1000 * 60 * 60 * 24)) / 30));
  const paidAmount = booking?.paidAmount || 0;
  const remainingAmount = booking?.remainingAmount || 0;
  const paidMonths = booking?.paidMonths || 0;
  const isShortStay = totalMonths <= 1;
  const isFullyPaid = booking?.paymentStatus === 'completed';

  const currentPaymentAmount = paymentType === 'full'
    ? monthlyRent * totalMonths + deposit
    : (booking?.depositPaid ? monthlyRent : monthlyRent + deposit);

  // Countdown timer
  useEffect(() => {
    if (phase !== "qr") return;

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          handlePaymentComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdownRef.current);
  }, [phase]);

  const handleProceedToPayment = () => {
    if (!paymentType && !isShortStay) {
      toast.error("Please select a payment option");
      return;
    }
    const type = isShortStay ? "full" : paymentType;
    setPaymentType(type);
    setPhase("qr");
    setCountdown(COUNTDOWN_SECONDS);
  };

  const handlePaymentComplete = async () => {
    setPhase("processing");
    try {
      const type = isShortStay ? "full" : paymentType;
      const res = await paymentService.demoProcessPayment(booking._id, type);
      const data = res.data?.data;
      setResult(data);
      setPhase("success");
      toast.success("Payment successful!");
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error("Demo payment error:", err);
      const message = err?.message || err?.response?.data?.message || "Payment failed";
      toast.error(message);
      setPhase("select");
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const circumference = 2 * Math.PI * 45;
  const progress = ((COUNTDOWN_SECONDS - countdown) / COUNTDOWN_SECONDS) * circumference;

  // ===== SUCCESS SCREEN =====
  if (phase === "success" && result) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
          {/* Animated green tick */}
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 animate-bounce">
            <CheckCircle className="h-10 w-10 text-emerald-600" />
          </div>

          <h2 className="mt-5 font-heading text-2xl font-bold text-gray-900">Payment Completed</h2>
          <p className="mt-1 text-sm text-emerald-600 font-semibold">Booking Confirmed</p>
          <p className="mt-1 text-xs text-gray-400">Demo Transaction Successful</p>

          {/* Transaction details */}
          <div className="mt-6 rounded-2xl bg-gray-50 p-4 text-left space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Transaction ID</span>
              <span className="font-mono font-semibold text-gray-900">{result.transactionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Receipt No.</span>
              <span className="font-mono font-semibold text-gray-900">{result.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Amount Paid</span>
              <span className="font-bold text-emerald-700">₹{Number(result.amount).toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Payment Date</span>
              <span className="font-semibold text-gray-900">{result.paymentDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Payment Time</span>
              <span className="font-semibold text-gray-900">{result.paymentTime}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Payment Mode</span>
              <span className="font-semibold text-gray-900">{result.paymentType === 'full' ? 'One-Time' : 'Monthly'}</span>
            </div>
          </div>

          <button onClick={onClose} className="mt-6 w-full rounded-full bg-emerald-700 py-3.5 text-sm font-semibold text-white hover:bg-emerald-800 transition">
            Done
          </button>
        </div>
      </div>
    );
  }

  // ===== PROCESSING SCREEN =====
  if (phase === "processing") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => {}}>
        <div className="w-full max-w-md rounded-3xl bg-white p-10 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center">
            <Loader2 className="h-12 w-12 text-emerald-600 animate-spin" />
          </div>
          <h2 className="mt-5 font-heading text-xl font-bold text-gray-900">Verifying Payment...</h2>
          <div className="mt-4 space-y-2 text-sm text-gray-500">
            <p className="animate-pulse">Processing...</p>
            <p className="animate-pulse" style={{ animationDelay: '0.5s' }}>Completing Transaction...</p>
          </div>
        </div>
      </div>
    );
  }

  // ===== QR CODE SCREEN =====
  if (phase === "qr") {
    const progressPercent = ((COUNTDOWN_SECONDS - countdown) / COUNTDOWN_SECONDS) * 100;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
        <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
            <div>
              <h2 className="font-heading text-lg font-bold text-gray-900">Demo Payment</h2>
              <p className="text-xs text-gray-400">Scan the QR code to simulate payment</p>
            </div>
            <button onClick={() => { clearInterval(countdownRef.current); setPhase("select"); }} className="rounded-full p-1 hover:bg-gray-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6 text-center">
            {/* QR Code */}
            <div className="mx-auto w-56 h-56 rounded-2xl border-2 border-gray-100 bg-white p-0 flex items-center justify-center overflow-hidden">
              <img src={QR_IMAGE} alt="Scan to Pay" className="w-full h-full object-cover object-center scale-110" />
            </div>

            {/* Amount */}
            <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 py-3 px-4">
              <div className="text-xs text-emerald-600 font-medium">Booking Amount</div>
              <div className="font-heading text-2xl font-bold text-emerald-700">₹{currentPaymentAmount.toLocaleString("en-IN")}</div>
            </div>

            {/* Transaction Summary */}
            <div className="mt-4 rounded-xl bg-gray-50 p-3 text-left text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500">PG</span>
                <span className="font-semibold text-gray-800">{booking?.pg?.title || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment Type</span>
                <span className="font-semibold text-gray-800">{paymentType === 'full' ? 'One-Time' : 'Monthly'}</span>
              </div>
              {paymentType === 'monthly' && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Month</span>
                  <span className="font-semibold text-gray-800">{paidMonths + 1} of {totalMonths}</span>
                </div>
              )}
            </div>

            {/* Circular Countdown */}
            <div className="mt-5 flex flex-col items-center">
              <div className="relative h-24 w-24">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="#e5e7eb" strokeWidth="6" />
                  <circle
                    cx="50" cy="50" r="45" fill="none"
                    stroke="#047857" strokeWidth="6" strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - progress}
                    className="transition-all duration-1000 ease-linear"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-heading text-2xl font-bold text-gray-900">{countdown}</span>
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                {countdown > 0 ? "Waiting for payment..." : "Time's up!"}
              </p>
            </div>

            {/* Status */}
            <div className="mt-4 flex items-center justify-center gap-2 text-sm">
              <div className="h-2 w-2 rounded-full bg-orange-400 animate-pulse" />
              <span className="text-gray-600 font-medium">
                {countdown > 20 ? "Waiting..." : countdown > 5 ? "Scanning..." : "Almost done..."}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== SELECT PAYMENT TYPE SCREEN =====
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="font-heading text-lg font-bold text-gray-900">Payment</h2>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-gray-100"><X className="h-5 w-5" /></button>
        </div>

        <div className="p-6">
          {isFullyPaid ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center">
              <CheckCircle className="mx-auto h-10 w-10 text-emerald-600" />
              <p className="mt-2 font-semibold text-emerald-800">Fully Paid</p>
              <p className="text-sm text-emerald-600">₹{paidAmount.toLocaleString("en-IN")} paid of ₹{(monthlyRent * totalMonths + deposit).toLocaleString("en-IN")}</p>
            </div>
          ) : isShortStay ? (
            <>
              {/* Booking Summary for short stay */}
              <div className="rounded-2xl bg-gray-50 p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">PG Name</span><span className="font-semibold">{booking?.pg?.title || 'N/A'}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Check-in</span><span className="font-semibold">{booking?.checkInDate ? new Date(booking.checkInDate).toLocaleDateString('en-IN') : 'N/A'}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Check-out</span><span className="font-semibold">{booking?.checkOutDate ? new Date(booking.checkOutDate).toLocaleDateString('en-IN') : 'N/A'}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Stay Duration</span><span className="font-semibold">{totalMonths <= 1 ? `${booking?.totalDays || booking?.numberOfDays || 0} days` : `${totalMonths} months`}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Monthly Rent</span><span className="font-semibold">₹{monthlyRent.toLocaleString("en-IN")}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Calculated Rent</span><span className="font-semibold">₹{(booking?.stayPrice || monthlyRent).toLocaleString("en-IN")}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Refundable Deposit</span><span className="font-semibold">₹{deposit.toLocaleString("en-IN")}</span></div>
                <div className="flex justify-between border-t border-gray-200 pt-2"><span className="font-semibold text-gray-900">Total Amount</span><span className="font-bold text-emerald-700">₹{(booking?.totalPrice || monthlyRent + deposit).toLocaleString("en-IN")}</span></div>
              </div>

              <button onClick={() => { setPaymentType("full"); handleProceedToPayment(); }} className="mt-4 w-full rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-4 text-left hover:bg-emerald-100 transition">
                <div className="flex items-center gap-3">
                  <CreditCard className="h-5 w-5 text-emerald-700" />
                  <div>
                    <div className="font-semibold text-emerald-800">Proceed to Payment</div>
                    <div className="text-xs text-emerald-600">Pay ₹{(booking?.totalPrice || monthlyRent + deposit).toLocaleString("en-IN")} now</div>
                  </div>
                </div>
              </button>
            </>
          ) : (
            <>
              {/* Booking Summary for long stay */}
              <div className="rounded-2xl bg-gray-50 p-4 space-y-2 text-sm mb-5">
                <div className="flex justify-between"><span className="text-gray-500">PG Name</span><span className="font-semibold">{booking?.pg?.title || 'N/A'}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Monthly Rent</span><span className="font-semibold">₹{monthlyRent.toLocaleString("en-IN")}/mo</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Stay Duration</span><span className="font-semibold">{totalMonths} month(s)</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Refundable Deposit</span><span className="font-semibold">₹{deposit.toLocaleString("en-IN")}</span></div>
                <div className="flex justify-between border-t border-gray-200 pt-2"><span className="font-semibold text-gray-900">Total</span><span className="font-bold text-emerald-700">₹{(monthlyRent * totalMonths + deposit).toLocaleString("en-IN")}</span></div>
              </div>

              {paidAmount > 0 && (
                <div className="mb-5 rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs text-blue-700">
                  Paid: ₹{paidAmount.toLocaleString("en-IN")} ({paidMonths}/{totalMonths} months) | Remaining: ₹{remainingAmount.toLocaleString("en-IN")}
                </div>
              )}

              <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Choose Payment Method</div>

              <div className="space-y-3">
                {/* One-Time Payment */}
                <button onClick={() => setPaymentType("full")} className={`w-full rounded-2xl border-2 p-4 text-left transition ${paymentType === "full" ? "border-emerald-700 bg-emerald-50" : "border-gray-200 hover:border-gray-300"}`}>
                  <div className="flex items-center gap-3">
                    <Wallet className="h-5 w-5 text-emerald-700" />
                    <div>
                      <div className="font-semibold text-gray-900">One-Time Payment</div>
                      <div className="text-xs text-gray-500">₹{(monthlyRent * totalMonths + deposit).toLocaleString("en-IN")} — pay everything at once</div>
                    </div>
                  </div>
                </button>

                {/* Monthly Payment */}
                <button onClick={() => setPaymentType("monthly")} className={`w-full rounded-2xl border-2 p-4 text-left transition ${paymentType === "monthly" ? "border-emerald-700 bg-emerald-50" : "border-gray-200 hover:border-gray-300"}`}>
                  <div className="flex items-center gap-3">
                    <CreditCard className="h-5 w-5 text-emerald-700" />
                    <div>
                      <div className="font-semibold text-gray-900">Monthly Payment</div>
                      <div className="text-xs text-gray-500">₹{monthlyRent.toLocaleString("en-IN")}/month + ₹{deposit.toLocaleString("en-IN")} deposit first month</div>
                    </div>
                  </div>
                </button>
              </div>
            </>
          )}

          {!isFullyPaid && (
            <button
              onClick={handleProceedToPayment}
              disabled={loading || (!paymentType && !isShortStay)}
              className="mt-5 w-full rounded-full bg-emerald-700 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
            >
              {loading ? "Processing..." : "Proceed to Payment"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
