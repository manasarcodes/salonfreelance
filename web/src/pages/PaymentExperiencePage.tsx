import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  QrCode,
  RefreshCw,
  WalletCards,
  XCircle,
} from "lucide-react";
import { formatCurrency } from "../config/theme";
import { api } from "../lib/api";

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (response: RazorpayFailureResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

type PaymentMode = "online" | "salon";
type Stage = "selection" | "checkout" | "qr" | "pending" | "failed" | "success";
type PaymentState = {
  services: string[];
  category: string;
  stylist: string;
  date: string;
  time: string;
  duration: number;
  price: number;
  taxes: number;
  discount: number;
  total: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  serviceIds: number[];
  staffId: number;
  startAt: string;
  giftCardCode?: string | null;
};

const fallback: PaymentState = {
  services: ["Signature Balayage"],
  category: "Women's Services",
  stylist: "Sofia Laurent",
  date: "Saturday, 18 October 2025",
  time: "11:30 AM",
  duration: 150,
  price: 4800,
  taxes: 864,
  discount: 0,
  total: 5664,
  customerName: "Maya Patel",
  customerPhone: "+91 98201 44120",
  customerEmail: "maya@example.com",
  serviceIds: [],
  staffId: 0,
  startAt: "",
};

async function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Unable to load Razorpay Checkout")), {
        once: true,
      });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Unable to load Razorpay Checkout"));
    document.body.appendChild(script);
  });
}

export function PaymentExperiencePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const booking = (location.state as PaymentState | null) || fallback;

  const [stage, setStage] = useState<Stage>("selection");
  const [mode, setMode] = useState<PaymentMode>("online");
  const [method, setMethod] = useState("UPI");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<{ id: number; booking_ref: string } | null>(null);

  const hasLiveSlot = booking.serviceIds.length > 0 && Boolean(booking.startAt);
  const total = booking.total || booking.price + booking.taxes - booking.discount;

  const ensureAppointmentCreated = async (payNow: boolean): Promise<{ id: number; booking_ref: string }> => {
    if (createdBooking) return createdBooking;
    const created = await api.createBooking({
      service_ids: booking.serviceIds,
      staff_id: booking.staffId || null,
      start_at: booking.startAt,
      customer_name: booking.customerName,
      customer_phone: booking.customerPhone,
      customer_email: booking.customerEmail,
      consultation_notes: "",
      consultation_quiz: null,
      reminder_consent: true,
      marketing_consent: false,
      gift_card_code: booking.giftCardCode || null,
      pay_now: payNow,
    });
    const record = { id: created.id, booking_ref: created.booking_ref };
    setCreatedBooking(record);
    return record;
  };

  const beginSalonBooking = async () => {
    setError("");
    setSubmitting(true);
    try {
      if (!hasLiveSlot) {
        setRequestId("PAY-AT-SALON-REQUEST");
        setStage("qr");
        return;
      }
      const created = await ensureAppointmentCreated(false);
      setRequestId(created.booking_ref);
      setStage("qr");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not reserve this slot.");
    } finally {
      setSubmitting(false);
    }
  };

  const requestVerification = () => {
    setStage("pending");
    setReference(`QR-${Date.now().toString().slice(-6)}`);
  };

  const startOnlinePayment = async () => {
    setError("");
    setSubmitting(true);
    try {
      if (!hasLiveSlot) {
        throw new Error("Please select a service and appointment slot in Booking before paying.");
      }

      const appointment = await ensureAppointmentCreated(true);
      const order = await api.createPaymentOrder(appointment.id);
      await loadRazorpay();

      if (!window.Razorpay) {
        throw new Error("Razorpay Checkout script is unavailable.");
      }

      const publicKey = import.meta.env.VITE_RAZORPAY_KEY_ID || order.key_id;
      if (!publicKey) {
        throw new Error("Razorpay Key ID is not configured.");
      }

      let settled = false;
      const checkout = new window.Razorpay({
        key: publicKey,
        amount: order.amount,
        currency: order.currency,
        name: "LUMIÈRE",
        description: booking.services.join(" + "),
        order_id: order.order_id,
        prefill: {
          name: booking.customerName,
          email: booking.customerEmail,
          contact: booking.customerPhone,
        },
        theme: { color: "#C6A77B" },
        modal: {
          ondismiss: () => {
            if (settled) return;
            setSubmitting(false);
            setError("Checkout closed before payment completed. No amount was charged.");
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          settled = true;
          try {
            const verified = await api.verifyRazorpayPayment({
              appointment_id: appointment.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (verified.status !== "paid") {
              throw new Error("Payment signature was not confirmed by the server.");
            }
            setReference(response.razorpay_payment_id);
            setRequestId(appointment.booking_ref);
            setStage("success");
          } catch (verifyErr) {
            setError(
              verifyErr instanceof Error
                ? verifyErr.message
                : "Payment verification failed. Contact the salon if you were debited."
            );
            setStage("failed");
          } finally {
            setSubmitting(false);
          }
        },
      });

      checkout.on("payment.failed", (response: RazorpayFailureResponse) => {
        settled = true;
        setSubmitting(false);
        setError(
          response?.error?.description ||
            "Razorpay reported a failed payment. No amount has been marked paid."
        );
        setStage("failed");
      });

      checkout.open();
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Unable to start Razorpay checkout.");
      setStage("failed");
    }
  };

  return (
    <div className="min-h-screen bg-[#F3EDE4] text-[#252321] px-5 sm:px-8 py-10 lg:py-14">
      <div className="max-w-6xl mx-auto">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[.14em] text-[#6B5D54] hover:text-[#252321] cursor-pointer"
        >
          <ArrowLeft size={14} /> Back to booking
        </button>

        <div className="text-center max-w-2xl mx-auto mt-8 mb-10">
          <p className="text-[10px] uppercase tracking-[.24em] text-[#9A7B56]">
            LUMIÈRE secure checkout
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl mt-2">
            {stage === "success" ? "Your Appointment Is Confirmed!" : "Complete Your Experience"}
          </h1>
          <p className="text-sm text-[#6B5D54] mt-3">
            Your reservation is held for the selected time while payment is completed.
          </p>
        </div>

        {!hasLiveSlot && stage !== "success" && (
          <div className="max-w-3xl mx-auto mb-5 rounded-2xl border border-[#C6A77B]/50 bg-white/80 p-4 text-xs sm:text-sm text-[#3D302C] flex flex-wrap items-center justify-between gap-3">
            <span>Select a live service, specialist, and appointment slot before checking out.</span>
            <Link
              to="/book"
              className="px-4 py-2 rounded-full bg-[#252321] text-[#F3EDE4] text-xs font-semibold uppercase tracking-wider"
            >
              Book Experience
            </Link>
          </div>
        )}

        {error && (
          <div className="max-w-3xl mx-auto mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {stage === "selection" && (
          <div className="grid lg:grid-cols-[1fr_1.1fr] gap-5 max-w-5xl mx-auto">
            <Summary booking={booking} total={total} />
            <div className="space-y-4">
              <PaymentOption
                active={mode === "online"}
                onClick={() => setMode("online")}
                icon={<WalletCards size={24} />}
                title="PAY ONLINE"
                description="Secure your appointment with an instant online payment."
                detail="UPI · Google Pay · PhonePe · Paytm · Debit Card · Credit Card · Net Banking"
              />
              <PaymentOption
                active={mode === "salon"}
                onClick={() => setMode("salon")}
                icon={<QrCode size={24} />}
                title="PAY AT SALON"
                description="Visit our salon and pay conveniently using our QR code."
                detail="Booking confirmation will be created with payment pending status."
              />
              {mode === "online" ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setStage("checkout")}
                  className="w-full rounded-full bg-[#252321] text-[#F3EDE4] py-4 text-xs font-semibold tracking-[.16em] cursor-pointer disabled:opacity-50"
                >
                  PAY NOW <span className="text-[#C6A77B]">· {formatCurrency(total)}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={beginSalonBooking}
                  className="w-full rounded-full bg-[#C6A77B] text-[#252321] py-4 text-xs font-semibold tracking-[.12em] cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "RESERVING..." : "CONFIRM BOOKING & PAY AT SALON"}
                </button>
              )}
              <p className="text-center text-[10px] text-[#8E7968]">
                By continuing, you agree to the LUMIÈRE cancellation policy.
              </p>
            </div>
          </div>
        )}

        {stage === "checkout" && (
          <OnlineCheckout
            booking={booking}
            total={total}
            method={method}
            setMethod={setMethod}
            submitting={submitting}
            onBack={() => setStage("selection")}
            onPay={startOnlinePayment}
          />
        )}

        {stage === "failed" && (
          <StatusCard
            icon={<XCircle size={34} />}
            title="Payment could not be completed"
            copy={
              error ||
              "No amount has been marked as paid. You can retry from the secure Razorpay checkout."
            }
            action="Retry Payment"
            onAction={() => {
              setError("");
              setStage("checkout");
            }}
          />
        )}

        {stage === "qr" && (
          <QrPayment
            booking={booking}
            total={total}
            reference={requestId}
            onRequest={requestVerification}
          />
        )}

        {stage === "pending" && (
          <StatusCard
            icon={<Clock3 size={34} />}
            title="Payment verification requested"
            copy="Your claim has been sent to the LUMIÈRE administrator. Your booking remains payment pending until the salon verifies the transfer."
            action="View Client Portal"
            onAction={() => navigate("/portal?tab=payments")}
          />
        )}

        {stage === "success" && (
          <StatusCard
            icon={<CheckCircle2 size={34} />}
            title="Your Appointment Is Confirmed!"
            copy={`Payment verified (${reference}). Booking Reference: ${requestId || "Confirmed"}.`}
            action="View My Appointments"
            onAction={() => navigate("/portal")}
          />
        )}
      </div>
    </div>
  );
}

function Summary({ booking, total }: { booking: PaymentState; total: number }) {
  return (
    <section className="bg-[#3D302C] text-[#F3EDE4] rounded-[28px] p-6 sm:p-8">
      <p className="text-[10px] uppercase tracking-[.18em] text-[#C6A77B]">Booking summary</p>
      <h2 className="font-editorial text-3xl mt-3">{booking.services.join(" + ")}</h2>
      <span className="inline-block mt-2 rounded-full bg-[#C6A77B]/20 text-[#C6A77B] px-3 py-1 text-[10px] uppercase tracking-[.12em]">
        {booking.category}
      </span>
      <div className="grid grid-cols-2 gap-5 mt-7 pt-5 border-t border-white/10 text-sm">
        <Info label="Stylist" value={booking.stylist} />
        <Info label="Date & time" value={`${booking.date} · ${booking.time}`} />
        <Info label="Duration" value={`${booking.duration} minutes`} />
        <Info label="Guest" value={booking.customerName} />
      </div>
      <div className="space-y-2 mt-7 pt-5 border-t border-white/10 text-sm">
        <Line label="Service price" value={formatCurrency(booking.price)} />
        <Line label="Applicable taxes" value={formatCurrency(booking.taxes)} />
        <Line label="Discount" value={`- ${formatCurrency(booking.discount)}`} />
        <Line bold label="Final payable" value={formatCurrency(total)} />
      </div>
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-[.14em] text-[#E6D6D0]/60">{label}</p>
      <p className="mt-1 text-xs leading-relaxed">{value}</p>
    </div>
  );
}

function Line({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div
      className={`flex justify-between ${
        bold ? "pt-3 border-t border-white/10 text-base font-semibold" : "text-[#E6D6D0]/80"
      }`}
    >
      <span>{label}</span>
      <span className={bold ? "text-[#C6A77B]" : "text-[#F3EDE4]"}>{value}</span>
    </div>
  );
}

function PaymentOption({
  active,
  onClick,
  icon,
  title,
  description,
  detail,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  description: string;
  detail: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-[24px] border p-5 transition cursor-pointer ${
        active
          ? "border-[#C6A77B] bg-white shadow-[0_16px_35px_-24px_rgba(61,48,44,.5)]"
          : "border-[#D8CBBE] bg-white/60 hover:border-[#C6A77B]"
      }`}
    >
      <div className="flex gap-4">
        <span
          className={`w-12 h-12 rounded-2xl grid place-items-center ${
            active ? "bg-[#C6A77B] text-[#252321]" : "bg-[#E6D6D0] text-[#8D6A45]"
          }`}
        >
          {icon}
        </span>
        <span className="flex-1">
          <span className="flex justify-between items-center">
            <strong className="text-xs tracking-[.14em]">{title}</strong>
            <span
              className={`w-4 h-4 rounded-full border-2 ${
                active ? "border-[#C6A77B] bg-[#C6A77B]" : "border-[#D8CBBE]"
              }`}
            />
          </span>
          <span className="block text-sm mt-2 text-[#6B5D54]">{description}</span>
          <span className="block text-[10px] mt-3 text-[#9A7B56]">{detail}</span>
        </span>
      </div>
    </button>
  );
}

function OnlineCheckout({
  booking,
  total,
  method,
  setMethod,
  submitting,
  onBack,
  onPay,
}: {
  booking: PaymentState;
  total: number;
  method: string;
  setMethod: (s: string) => void;
  submitting: boolean;
  onBack: () => void;
  onPay: () => void;
}) {
  return (
    <div className="max-w-4xl mx-auto grid lg:grid-cols-[1fr_.85fr] gap-5">
      <Summary booking={booking} total={total} />
      <section className="bg-white/75 border border-[#E2D8CD] rounded-[28px] p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs text-[#567056]">
          <LockKeyhole size={15} /> Secure payment · Razorpay hosted checkout
        </div>
        <h2 className="font-editorial text-3xl mt-5">Choose payment method</h2>
        <div className="grid grid-cols-2 gap-2 mt-6">
          {["UPI", "Google Pay", "PhonePe", "Paytm", "Debit Card", "Credit Card", "Net Banking"].map(
            (item) => (
              <button
                key={item}
                type="button"
                onClick={() => setMethod(item)}
                className={`rounded-xl border px-3 py-3 text-xs cursor-pointer ${
                  method === item ? "border-[#C6A77B] bg-[#E6D6D0]/60" : "border-[#E2D8CD] bg-white"
                }`}
              >
                {item}
              </button>
            )
          )}
        </div>
        <div className="mt-7 rounded-2xl bg-[#F3EDE4] p-4 text-sm flex justify-between">
          <span>Total due</span>
          <strong>{formatCurrency(total)}</strong>
        </div>
        <button
          type="button"
          disabled={submitting}
          onClick={onPay}
          className="mt-5 w-full rounded-full bg-[#252321] text-[#F3EDE4] py-4 text-xs font-semibold tracking-[.14em] cursor-pointer disabled:opacity-50"
        >
          {submitting ? (
            "OPENING RAZORPAY CHECKOUT..."
          ) : (
            <>
              PAY NOW <span className="text-[#C6A77B]">· {formatCurrency(total)}</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 w-full text-xs text-[#8D6A45] cursor-pointer"
        >
          ← Choose another payment method
        </button>
        <p className="text-[10px] text-[#8E7968] mt-5 leading-relaxed">
          The server creates the Razorpay order and verifies the checkout signature with HMAC-SHA256.
        </p>
      </section>
    </div>
  );
}

function QrPayment({
  booking,
  total,
  reference,
  onRequest,
}: {
  booking: PaymentState;
  total: number;
  reference: string;
  onRequest: () => void;
}) {
  return (
    <div className="max-w-4xl mx-auto grid lg:grid-cols-[.8fr_1.2fr] gap-5">
      <section className="bg-[#3D302C] text-[#F3EDE4] rounded-[28px] p-7 text-center">
        <p className="text-[10px] uppercase tracking-[.18em] text-[#C6A77B]">Official LUMIÈRE UPI</p>
        <h2 className="font-editorial text-3xl mt-2">Scan to pay at salon</h2>
        <div className="mt-7 bg-white rounded-[24px] p-5 max-w-[235px] mx-auto">
          <div className="aspect-square bg-[#F3EDE4] rounded-xl grid place-items-center border-8 border-white">
            <QrCode size={150} strokeWidth={1.3} className="text-[#252321]" />
          </div>
          <p className="text-[#252321] text-[10px] mt-3">
            Official QR will render here after salon admin upload
          </p>
        </div>
        <p className="text-2xl font-editorial text-[#C6A77B] mt-6">{formatCurrency(total)}</p>
        <p className="text-xs text-white/65 mt-1">Payable to LUMIÈRE Bengaluru</p>
      </section>
      <section className="bg-white/75 border border-[#E2D8CD] rounded-[28px] p-6 sm:p-8">
        <p className="text-[10px] uppercase tracking-[.18em] text-[#9A7B56]">Booking {reference}</p>
        <h2 className="font-editorial text-3xl mt-2">Complete your salon payment</h2>
        <div className="mt-6 grid sm:grid-cols-2 gap-4 text-sm">
          <Info label="Customer" value={booking.customerName} />
          <Info label="Service" value={booking.services.join(" + ")} />
          <Info label="Amount due" value={formatCurrency(total)} />
          <Info label="Payment status" value="Pending verification" />
        </div>
        <ol className="mt-7 space-y-4 text-sm text-[#6B5D54] list-decimal list-inside">
          <li>Open Google Pay, PhonePe, Paytm or another UPI app.</li>
          <li>Scan the official LUMIÈRE QR code.</li>
          <li>Verify the salon name and amount.</li>
          <li>Complete payment.</li>
          <li>Show payment confirmation to the salon receptionist.</li>
        </ol>
        <button
          type="button"
          onClick={onRequest}
          className="mt-8 w-full rounded-full bg-[#C6A77B] text-[#252321] py-4 text-xs font-semibold tracking-[.12em] cursor-pointer"
        >
          I HAVE COMPLETED PAYMENT
        </button>
        <p className="text-[10px] text-[#8E7968] mt-4 leading-relaxed">
          This creates a verification request only. It does not mark the payment successful; an
          administrator must verify the transfer.
        </p>
      </section>
    </div>
  );
}

function StatusCard({
  icon,
  title,
  copy,
  action,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  copy: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <section className="max-w-xl mx-auto bg-white/75 border border-[#E2D8CD] rounded-[28px] p-8 sm:p-12 text-center">
      <div className="w-20 h-20 rounded-full border border-[#C6A77B] text-[#9A7B56] grid place-items-center mx-auto">
        {icon}
      </div>
      <h2 className="font-editorial text-3xl mt-6">{title}</h2>
      <p className="text-sm text-[#6B5D54] leading-relaxed mt-3">{copy}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-7 rounded-full bg-[#252321] text-[#F3EDE4] px-6 py-3.5 text-xs font-semibold tracking-[.12em] inline-flex items-center gap-2 cursor-pointer"
      >
        <RefreshCw size={14} />
        {action}
      </button>
    </section>
  );
}
