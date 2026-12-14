import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Award,
  Calendar,
  Download,
  Gift,
  RefreshCw,
  Sparkles,
  Star,
  UserCheck,
  XCircle,
} from "lucide-react";
import { formatCurrency } from "../config/theme";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import type {
  AvailableSlot,
  Booking,
  ConsultationQuizResponse,
  GiftCard,
  LoyaltySummary,
} from "../types/salon";

const REWARDS = [
  { name: "Botanical Scalp Elixir Ritual", points: 100 },
  { name: "₹500 Atelier Treatment Credit", points: 250 },
  { name: "Complimentary Atelier Nail Care", points: 400 },
];

export function CustomerPortalPage() {
  const { user, login, register, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "appointments";

  const [tab, setTab] = useState(initialTab);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(true);
  const [authError, setAuthError] = useState("");

  // Portal Data
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [quiz, setQuiz] = useState<ConsultationQuizResponse | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlots, setRescheduleSlots] = useState<AvailableSlot[]>([]);
  const [selectedNewSlot, setSelectedNewSlot] = useState<string>("");

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewConsentGallery, setReviewConsentGallery] = useState(false);

  // Gift card purchase & balance check
  const [gcRecipient, setGcRecipient] = useState("");
  const [gcAmount, setGcAmount] = useState(1500);
  const [gcCheckCode, setGcCheckCode] = useState("");
  const [gcCheckResult, setGcCheckResult] = useState<string>("");

  const loadPortalData = async () => {
    try {
      const [b, l, g, q] = await Promise.all([
        api.getMyBookings(),
        api.getLoyalty(),
        api.getMyGiftCards(),
        api.getMyQuiz(),
      ]);
      setBookings(b);
      setLoyalty(l);
      setGiftCards(g);
      setQuiz(q);
    } catch {
      // handled per section
    }
  };

  useEffect(() => {
    if (user) {
      loadPortalData();
    }
  }, [user]);

  useEffect(() => {
    if (!rescheduleTarget || !rescheduleDate) return;
    api
      .getAvailableSlots(rescheduleDate, [rescheduleTarget.service_id], rescheduleTarget.staff_id)
      .then(setRescheduleSlots)
      .catch(() => setRescheduleSlots([]));
  }, [rescheduleTarget, rescheduleDate]);

  const upcoming = useMemo(
    () =>
      bookings.filter(
        (b) =>
          (b.status === "pending" || b.status === "confirmed") &&
          new Date(b.start_at).getTime() >= Date.now() - 3600000
      ),
    [bookings]
  );

  const past = useMemo(
    () => bookings.filter((b) => !upcoming.some((u) => u.id === b.id)),
    [bookings, upcoming]
  );

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (authMode === "login") {
        await login({ phone: phone.trim(), password });
      } else {
        await register({ name, phone: phone.trim(), password, marketing_consent: marketingConsent });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    }
  };

  const quickFillDemo = (demoPhone: string, demoPass: string) => {
    setAuthMode("login");
    setPhone(demoPhone);
    setPassword(demoPass);
  };

  const handleCancelBooking = async (bookingId: number) => {
    setErrorMsg("");
    setStatusMsg("");
    try {
      await api.updateBookingStatus(bookingId, "cancelled");
      setStatusMsg("Appointment cancelled cleanly.");
      await loadPortalData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to cancel booking");
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget || !selectedNewSlot) return;
    setErrorMsg("");
    setStatusMsg("");
    try {
      await api.rescheduleBooking(rescheduleTarget.id, selectedNewSlot, rescheduleTarget.staff_id);
      setStatusMsg("Appointment rescheduled successfully.");
      setRescheduleTarget(null);
      setRescheduleDate("");
      setSelectedNewSlot("");
      await loadPortalData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Reschedule conflict");
    }
  };

  const handleRedeem = async (points: number, rewardName: string) => {
    setErrorMsg("");
    setStatusMsg("");
    try {
      const updated = await api.redeemLoyalty(points, rewardName);
      setLoyalty(updated);
      setStatusMsg(`Redeemed "${rewardName}" for ${points} points!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Redemption failed");
    }
  };

  const handlePurchaseGiftCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");
    try {
      const created = await api.purchaseGiftCard(gcRecipient, gcAmount);
      setGiftCards((prev) => [created, ...prev]);
      setGcRecipient("");
      setStatusMsg(`Gift voucher ${created.code} issued for ${created.recipient_email}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gift card purchase failed");
    }
  };

  const handleCheckBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gcCheckCode.trim()) return;
    try {
      const res = await api.checkGiftCardBalance(gcCheckCode.trim());
      setGcCheckResult(
        `${res.code}: ${formatCurrency(res.remaining_balance)} remaining of ${formatCurrency(res.initial_balance)} (${res.active ? "Active" : "Inactive"})`
      );
    } catch {
      setGcCheckResult("Gift card code not found.");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setErrorMsg("");
    try {
      await api.submitReview({
        appointment_id: reviewTarget.id,
        rating: reviewRating,
        comment: reviewComment,
        consent_gallery: reviewConsentGallery,
      });
      setReviewTarget(null);
      setReviewComment("");
      setStatusMsg("Thank you—your review has been submitted for atelier publication.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not submit review");
    }
  };

  if (authLoading) {
    return <div className="max-w-4xl mx-auto px-6 py-20 text-center text-sm text-[#57534E]">Loading portal...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-16 animate-editorial-enter">
        <div className="bg-[#FAF7F2] border border-[#3D302C]/15 rounded-3xl p-8 sm:p-10 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C6A77B] font-semibold">
              LUMIÈRE Private Access
            </p>
            <h1 className="font-editorial text-3xl text-[#252321]">
              {authMode === "login" ? "LUMIÈRE Client Portal" : "Create LUMIÈRE Profile"}
            </h1>
            <p className="text-sm text-[#3D302C]/75">
              Manage Women&apos;s &amp; Men&apos;s appointments, LUMIÈRE Privé rewards, consultation notes, and gift vouchers.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === "register" && (
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm focus:outline-none focus:border-[#9A7B56]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98201 44120"
                className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm focus:outline-none focus:border-[#9A7B56]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="give ur own password"
                className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm focus:outline-none focus:border-[#9A7B56]"
              />
            </div>

            {authMode === "register" && (
              <label className="flex items-center gap-2 text-xs text-[#57534E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="accent-[#9A7B56]"
                />
                Receive seasonal invitations & loyalty updates
              </label>
            )}

            <button
              type="submit"
              className="w-full bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-semibold uppercase tracking-[0.14em] py-4 rounded-full transition-colors cursor-pointer"
            >
              {authMode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          <div className="text-center text-xs text-[#57534E]">
            {authMode === "login" ? (
              <button
                type="button"
                onClick={() => setAuthMode("register")}
                className="underline hover:text-[#1C1917] cursor-pointer"
              >
                New guest? Create your Client Portal account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="underline hover:text-[#1C1917] cursor-pointer"
              >
                Already registered? Sign in
              </button>
            )}
          </div>

          {/* Demo Credentials Helper */}
          <div className="pt-5 border-t border-[#E6DFD5] space-y-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#9A7B56] text-center font-medium">
              Quick Demo Client
            </p>
            <button
              type="button"
              onClick={() => quickFillDemo("9820144120", "ClientPass!23")}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F3EFE8] hover:bg-[#E6DFD5] text-[#1C1917] text-xs font-medium cursor-pointer"
            >
              Fill Demo Client (9820144120)
            </button>
            <p className="text-center text-[11px] text-[#57534E]">
              Staff or Admin?{" "}
              <Link to="/admin" className="underline text-[#9A7B56] hover:text-[#1C1917]">
                Sign in at Atelier Studio
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-12 lg:py-16 animate-editorial-enter space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#3D302C]/15 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#C6A77B] font-semibold">
            LUMIÈRE Privé · Welcome Back, {user.name}
          </p>
          <h1 className="font-editorial text-4xl font-medium text-[#252321] mt-1">
            Client Sanctuary
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "appointments", label: "Appointments", icon: Calendar },
            { id: "quiz", label: "Style & Skin Profile", icon: UserCheck },
            { id: "loyalty", label: "LUMIÈRE Privé", icon: Award },
            { id: "gifts", label: "Gift Cards", icon: Gift },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  tab === item.id
                    ? "bg-[#252321] text-[#F3EDE4]"
                    : "bg-[#FAF7F2] border border-[#3D302C]/12 text-[#3D302C] hover:border-[#C6A77B]"
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#C6A77B]" />
                {item.label}
              </button>
            );
          })}
          {(user.role === "admin" || user.role === "staff") && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-[0.12em] bg-[#C6A77B] text-[#252321]"
            >
              Open Admin Studio
            </Link>
          )}
        </div>
      </div>

      {/* Quick Experience Launcher (Women's & Men's Services directly from Client Portal) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/book?experience=women"
          className="group rounded-2xl border border-[#3D302C]/15 bg-[#FAF7F2] hover:border-[#C6A77B] p-5 flex items-center justify-between gap-4 transition-all"
        >
          <div className="flex items-center gap-4">
            <img
              src="/images/hero-women.jpg"
              alt="Women's Experience"
              className="w-14 h-14 rounded-xl object-cover object-top shrink-0"
            />
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6A77B] font-semibold">
                For Her · Ivory Suite
              </p>
              <p className="font-editorial text-xl text-[#252321] group-hover:text-[#3D302C]">
                Explore &amp; Book Women&apos;s Services
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.14em] px-4 py-2 rounded-full bg-[#252321] text-[#F3EDE4] group-hover:bg-[#C6A77B] group-hover:text-[#252321] transition-colors shrink-0">
            Book →
          </span>
        </Link>

        <Link
          to="/men-services"
          className="group rounded-2xl border border-[#C6A77B]/35 bg-[#252321] text-[#F3EDE4] hover:border-[#C6A77B] p-5 flex items-center justify-between gap-4 transition-all"
        >
          <div className="flex items-center gap-4">
            <img
              src="/images/hero-men.jpg"
              alt="Men's Services"
              className="w-14 h-14 rounded-xl object-cover object-top shrink-0"
            />
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6A77B] font-semibold">
                For Him · Espresso Atelier
              </p>
              <p className="font-editorial text-xl text-[#F3EDE4]">
                Explore &amp; Book Men&apos;s Services
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.14em] px-4 py-2 rounded-full bg-[#C6A77B] text-[#252321] group-hover:bg-[#F3EDE4] transition-colors shrink-0">
            Explore →
          </span>
        </Link>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: Appointments */}
      {tab === "appointments" && (
        <div className="space-y-10">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#1C1917]">Upcoming Reservations</h2>
              <Link
                to="/book"
                className="text-xs font-medium uppercase tracking-[0.14em] bg-[#1C1917] text-[#FAF8F5] px-5 py-2.5 rounded-full hover:bg-[#9A7B56] transition-colors"
              >
                + New Booking
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#F3EFE8] border border-[#E6DFD5] text-sm text-[#57534E]">
                No upcoming appointments scheduled.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {upcoming.map((ap) => (
                  <div key={ap.id} className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A7B56]">
                          {ap.booking_ref}
                        </span>
                        <h3 className="font-editorial text-xl text-[#1C1917] mt-0.5">
                          {ap.service_names.join(" + ")}
                        </h3>
                        <p className="text-xs text-[#57534E] mt-1">with {ap.staff_name}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-[11px] uppercase tracking-wider bg-[#F3EFE8] text-[#1C1917] font-medium">
                        {ap.status}
                      </span>
                    </div>

                    <div className="text-sm text-[#1C1917] flex items-center justify-between pt-2 border-t border-[#E6DFD5]">
                      <span>
                        {new Date(ap.start_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                      <span className="font-medium">{formatCurrency(ap.total_price)}</span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <a
                        href={`/api/bookings/${ap.id}/ics`}
                        download={`${ap.booking_ref}.ics`}
                        className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-full border border-[#E6DFD5] hover:border-[#9A7B56]"
                      >
                        <Download className="w-3.5 h-3.5" /> .ics
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(ap);
                          setRescheduleDate(ap.start_at.slice(0, 10));
                        }}
                        className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-full border border-[#E6DFD5] hover:border-[#9A7B56] cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(ap.id)}
                        className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-full border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="font-editorial text-2xl text-[#1C1917]">Visit History</h2>
            {past.length === 0 ? (
              <p className="text-sm text-[#57534E]">No past appointments yet.</p>
            ) : (
              <div className="space-y-3">
                {past.map((ap) => (
                  <div
                    key={ap.id}
                    className="bg-white border border-[#E6DFD5] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-mono text-[#9A7B56]">{ap.booking_ref}</p>
                      <p className="font-editorial text-lg text-[#1C1917]">
                        {ap.service_names.join(" + ")} · <span className="text-sm font-sans text-[#57534E]">{ap.staff_name}</span>
                      </p>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {new Date(ap.start_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">{formatCurrency(ap.total_price)}</span>
                      <span className="px-3 py-1 rounded-full text-[11px] uppercase tracking-wider bg-[#F3EFE8] text-[#57534E]">
                        {ap.status}
                      </span>
                      {ap.status === "completed" && (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(ap)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#9A7B56] hover:underline cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" /> Leave Review
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Beauty Consultation Quiz Profile */}
      {tab === "quiz" && (
        <div className="bg-white border border-[#E6DFD5] rounded-3xl p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-editorial text-2xl text-[#1C1917]">Beauty Consultation Profile</h2>
              <p className="text-sm text-[#57534E]">
                Shared privately with your stylist prior to every appointment.
              </p>
            </div>
            <Link
              to="/consultation"
              className="inline-flex items-center gap-2 bg-[#1C1917] text-[#FAF8F5] text-xs uppercase tracking-[0.14em] px-6 py-3 rounded-full"
            >
              <Sparkles className="w-4 h-4" /> Update Consultation Quiz
            </Link>
          </div>

          {quiz && (quiz.hair_type || quiz.skin_type || quiz.desired_look) ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD5]">
                <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Hair Type</p>
                <p className="font-medium mt-1 text-sm">{quiz.hair_type || "—"}</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD5]">
                <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Skin Type</p>
                <p className="font-medium mt-1 text-sm">{quiz.skin_type || "—"}</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD5]">
                <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Desired Look</p>
                <p className="font-medium mt-1 text-sm">{quiz.desired_look || "—"}</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD5]">
                <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Concerns</p>
                <p className="font-medium mt-1 text-sm">
                  {quiz.concerns.length ? quiz.concerns.join(", ") : "None noted"}
                </p>
              </div>
              {quiz.notes && (
                <div className="sm:col-span-2 lg:col-span-4 p-4 rounded-2xl bg-[#F3EFE8] text-sm text-[#1C1917]">
                  <strong className="text-xs uppercase tracking-wider text-[#9A7B56] block mb-1">
                    Allergies & Preferences
                  </strong>
                  {quiz.notes}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#57534E]">
              You haven’t completed your consultation quiz yet. Take 60 seconds to personalize your next visit.
            </p>
          )}
        </div>
      )}

      {/* TAB 3: Loyalty & Rewards */}
      {tab === "loyalty" && loyalty && (
        <div className="space-y-8">
          <div className="bg-[#1C1917] text-[#FAF8F5] rounded-3xl p-8 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56]">Atelier Privilege Tier</p>
              <h2 className="font-editorial text-4xl">{loyalty.tier}</h2>
              <p className="text-sm text-[#E6DFD5]/80">
                {loyalty.next_tier
                  ? `${loyalty.points_to_next_tier} points away from ${loyalty.next_tier}`
                  : "You have unlocked our highest Atelier Privé tier."}
              </p>
            </div>
            <div className="md:text-right space-y-2">
              <p className="text-xs uppercase tracking-[0.16em] text-[#E6DFD5]/70">Available Balance</p>
              <p className="font-editorial text-5xl text-[#9A7B56]">{loyalty.total_points} pts</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {REWARDS.map((r) => (
              <div key={r.name} className="bg-white border border-[#E6DFD5] rounded-2xl p-6 flex flex-col justify-between space-y-4">
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#9A7B56] font-medium">
                    {r.points} Points
                  </span>
                  <h3 className="font-editorial text-xl text-[#1C1917] mt-1">{r.name}</h3>
                </div>
                <button
                  type="button"
                  disabled={loyalty.total_points < r.points}
                  onClick={() => handleRedeem(r.points, r.name)}
                  className="w-full bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.12em] py-3 rounded-full transition-colors disabled:opacity-35 cursor-pointer"
                >
                  Redeem Reward
                </button>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E6DFD5] rounded-2xl p-6 space-y-3">
            <h3 className="font-editorial text-xl text-[#1C1917]">Points Activity</h3>
            <div className="divide-y divide-[#E6DFD5]">
              {loyalty.entries.map((e) => (
                <div key={e.id} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-[#1C1917] capitalize">
                      {e.transaction_type} · {e.reference_id}
                    </p>
                    <p className="text-xs text-[#57534E]">
                      {new Date(e.created_at).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <span className={`font-medium ${e.points >= 0 ? "text-emerald-700" : "text-[#9A7B56]"}`}>
                    {e.points >= 0 ? `+${e.points}` : e.points} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Gift Cards */}
      {tab === "gifts" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handlePurchaseGiftCard} className="bg-white border border-[#E6DFD5] rounded-3xl p-7 space-y-4">
              <h2 className="font-editorial text-2xl text-[#1C1917]">Send a Digital Gift Card</h2>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">
                  Recipient Email
                </label>
                <input
                  type="email"
                  required
                  value={gcRecipient}
                  onChange={(e) => setGcRecipient(e.target.value)}
                  placeholder="friend@example.com"
                  className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm focus:outline-none focus:border-[#9A7B56]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1">
                  Value ({formatCurrency(gcAmount)})
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[1000, 2500, 5000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setGcAmount(amt)}
                      className={`py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                        gcAmount === amt
                          ? "bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]"
                          : "border-[#E6DFD5] text-[#57534E]"
                      }`}
                    >
                      {formatCurrency(amt)}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-[#9A7B56] hover:bg-[#7E6242] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] py-3.5 rounded-full transition-colors cursor-pointer"
              >
                Issue Gift Voucher
              </button>
            </form>

            <form onSubmit={handleCheckBalance} className="bg-[#F3EFE8] border border-[#E6DFD5] rounded-3xl p-7 space-y-3">
              <h3 className="font-editorial text-xl text-[#1C1917]">Check Voucher Balance</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={gcCheckCode}
                  onChange={(e) => setGcCheckCode(e.target.value)}
                  placeholder="GFT-LUXE-2026"
                  className="flex-1 rounded-xl border border-[#E6DFD5] bg-white px-4 py-2.5 text-sm uppercase"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF8F5] text-xs uppercase tracking-wider cursor-pointer"
                >
                  Check
                </button>
              </div>
              {gcCheckResult && <p className="text-xs text-[#1C1917] font-medium">{gcCheckResult}</p>}
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-editorial text-2xl text-[#1C1917]">Your Digital Vouchers</h2>
            {giftCards.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#F3EFE8] border border-[#E6DFD5] text-sm text-[#57534E]">
                No gift vouchers purchased or received yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {giftCards.map((gc) => (
                  <div key={gc.id} className="bg-[#1C1917] text-[#FAF8F5] rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-[0.18em] text-[#9A7B56]">
                        Atelier Gift Card
                      </span>
                      <span className="font-mono text-xs bg-[#292421] px-2.5 py-1 rounded">
                        {gc.code}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs text-[#E6DFD5]/70">Remaining Balance</p>
                      <p className="font-editorial text-3xl text-[#FAF8F5]">
                        {formatCurrency(gc.remaining_balance)}
                      </p>
                    </div>
                    <div className="text-xs text-[#E6DFD5]/70 pt-2 border-t border-[#2E2925] flex justify-between">
                      <span>For: {gc.recipient_email}</span>
                      <span>Exp: {new Date(gc.expires_at).toLocaleDateString("en-IN")}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6DFD5] rounded-3xl max-w-md w-full p-7 space-y-5">
            <h3 className="font-editorial text-2xl text-[#1C1917]">
              Reschedule {rescheduleTarget.booking_ref}
            </h3>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#57534E] mb-1.5">
                Select New Date
              </label>
              <input
                type="date"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
              {rescheduleSlots.map((s) => (
                <button
                  key={s.start_at}
                  type="button"
                  onClick={() => setSelectedNewSlot(s.start_at)}
                  className={`py-2 px-2 rounded-xl border text-xs cursor-pointer ${
                    selectedNewSlot === s.start_at
                      ? "bg-[#1C1917] text-white border-[#1C1917]"
                      : "border-[#E6DFD5] hover:border-[#9A7B56]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-5 py-2.5 rounded-full text-xs uppercase tracking-wider border border-[#E6DFD5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedNewSlot}
                onClick={handleConfirmReschedule}
                className="px-6 py-2.5 rounded-full text-xs uppercase tracking-wider bg-[#1C1917] text-[#FAF8F5] disabled:opacity-40 cursor-pointer"
              >
                Save New Time
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white border border-[#E6DFD5] rounded-3xl max-w-md w-full p-7 space-y-5"
          >
            <h3 className="font-editorial text-2xl text-[#1C1917]">Share Your Experience</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${n <= reviewRating ? "fill-[#9A7B56] text-[#9A7B56]" : "text-[#E6DFD5]"}`}
                  />
                </button>
              ))}
            </div>
            <textarea
              required
              minLength={5}
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Tell us about your visit..."
              className="w-full rounded-xl border border-[#E6DFD5] p-3 text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-[#57534E] cursor-pointer">
              <input
                type="checkbox"
                checked={reviewConsentGallery}
                onChange={(e) => setReviewConsentGallery(e.target.checked)}
                className="accent-[#9A7B56]"
              />
              I consent to featuring my review in the Atelier Gallery
            </label>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-5 py-2.5 rounded-full text-xs uppercase tracking-wider border border-[#E6DFD5] cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full text-xs uppercase tracking-wider bg-[#1C1917] text-[#FAF8F5] cursor-pointer"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
