import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Bell,
  CalendarDays,
  ChevronRight,
  Clock3,
  Download,
  Gift,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  RefreshCw,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
  WalletCards,
  X,
  XCircle,
} from "lucide-react";
import { SALON_THEME, formatCurrency } from "../config/theme";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import type {
  AvailableSlot,
  Booking,
  ConsultationQuizResponse,
  GiftCard,
  LoyaltySummary,
  Service,
  StaffMember,
} from "../types/salon";

type Tab =
  | "Client Dashboard"
  | "Book an Appointment"
  | "My Appointments"
  | "Booking History"
  | "My Payments"
  | "My Profile"
  | "Favourite Stylist"
  | "Loyalty Rewards"
  | "Offers & Discounts"
  | "Notifications"
  | "Help & Support";

const LINKS: { label: Tab; icon: typeof LayoutDashboard }[] = [
  { label: "Client Dashboard", icon: LayoutDashboard },
  { label: "Book an Appointment", icon: Plus },
  { label: "My Appointments", icon: CalendarDays },
  { label: "Booking History", icon: Clock3 },
  { label: "My Payments", icon: WalletCards },
  { label: "My Profile", icon: UserRound },
  { label: "Favourite Stylist", icon: Heart },
  { label: "Loyalty Rewards", icon: Award },
  { label: "Offers & Discounts", icon: Gift },
  { label: "Notifications", icon: Bell },
  { label: "Help & Support", icon: MessageCircle },
];

const REWARDS = [
  { name: "Botanical Scalp Elixir Ritual", points: 100 },
  { name: "₹500 LUMIÈRE Treatment Credit", points: 250 },
  { name: "Complimentary Atelier Nail Care", points: 400 },
];

const BOOKING_NOTIFICATION_COPY: Record<Booking["status"], string> = {
  pending: "Your booking is awaiting confirmation.",
  confirmed: "Your appointment is confirmed.",
  completed: "Your appointment has been completed.",
  cancelled: "Your appointment was cancelled.",
  no_show: "Your appointment was marked as a no-show.",
};

export function CustomerPortalPage() {
  const { user, login, register, logout, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const initialTabParam = searchParams.get("tab");

  const [active, setActive] = useState<Tab>(() => {
    if (initialTabParam === "gifts") return "Offers & Discounts";
    if (initialTabParam === "loyalty") return "Loyalty Rewards";
    if (initialTabParam === "quiz") return "My Profile";
    if (initialTabParam === "book") return "Book an Appointment";
    return "Client Dashboard";
  });
  const [mobile, setMobile] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Auth state
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(true);
  const [authError, setAuthError] = useState("");

  // Live Portal Data
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [quiz, setQuiz] = useState<ConsultationQuizResponse | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [favoriteStaffId, setFavoriteStaffId] = useState<number | null>(null);

  // Reschedule modal
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleStaffId, setRescheduleStaffId] = useState<number | null>(null);
  const [rescheduleSlots, setRescheduleSlots] = useState<AvailableSlot[]>([]);
  const [selectedNewSlot, setSelectedNewSlot] = useState("");

  // Review modal
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewConsentGallery, setReviewConsentGallery] = useState(false);

  // Gift card purchase & balance check
  const [gcRecipient, setGcRecipient] = useState("");
  const [gcAmount, setGcAmount] = useState(1500);
  const [gcCheckCode, setGcCheckCode] = useState("");
  const [gcCheckResult, setGcCheckResult] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2600);
  };

  const loadPortalData = async () => {
    try {
      const [b, l, g, q, svcs, stf] = await Promise.all([
        api.getMyBookings(),
        api.getLoyalty(),
        api.getMyGiftCards(),
        api.getMyQuiz(),
        api.getServices(),
        api.getStaff(),
      ]);
      setBookings(b);
      setLoyalty(l);
      setGiftCards(g);
      setQuiz(q);
      setServices(svcs);
      setStaff(stf);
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
    if (!user) {
      setFavoriteStaffId(null);
      return;
    }

    const savedId = localStorage.getItem(`salon_favorite_stylist_${user.id}`);
    const parsedId = savedId ? Number(savedId) : null;
    setFavoriteStaffId(
      parsedId !== null && Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null
    );
  }, [user]);

  useEffect(() => {
    if (!rescheduleTarget || !rescheduleDate) return;
    api
      .getAvailableSlots(rescheduleDate, [rescheduleTarget.service_id], rescheduleStaffId)
      .then(setRescheduleSlots)
      .catch(() => setRescheduleSlots([]));
  }, [rescheduleTarget, rescheduleDate, rescheduleStaffId]);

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

  const nextAppt = upcoming[upcoming.length - 1] || upcoming[0] || null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (authMode === "login") {
        const identifier = phone.trim();
        await login({
          email: identifier.includes("@") ? identifier : undefined,
          phone: identifier.includes("@") ? undefined : identifier,
          password,
        });
      } else {
        await register({ name, phone: phone.trim(), password, marketing_consent: marketingConsent });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    setErrorMsg("");
    try {
      await api.updateBookingStatus(bookingId, "cancelled");
      notify("Appointment cancelled cleanly.");
      await loadPortalData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to cancel booking");
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget || !selectedNewSlot) return;
    const chosenSlot = rescheduleSlots.find((s) => s.start_at === selectedNewSlot);
    const targetStaffId = rescheduleStaffId ?? chosenSlot?.staff_id ?? rescheduleTarget.staff_id;
    setErrorMsg("");
    try {
      const updated = await api.rescheduleBooking(rescheduleTarget.id, selectedNewSlot, targetStaffId);
      notify(`Rescheduled with ${updated.staff_name}.`);
      setRescheduleTarget(null);
      setRescheduleDate("");
      setRescheduleStaffId(null);
      setSelectedNewSlot("");
      await loadPortalData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Reschedule conflict");
    }
  };

  const handleRedeem = async (points: number, rewardName: string) => {
    setErrorMsg("");
    try {
      const updated = await api.redeemLoyalty(points, rewardName);
      setLoyalty(updated);
      notify(`Redeemed "${rewardName}" for ${points} points!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Redemption failed");
    }
  };

  const handleToggleFavoriteStylist = (staffId: number) => {
    if (!user) return;

    const key = `salon_favorite_stylist_${user.id}`;
    setErrorMsg("");
    try {
      if (favoriteStaffId === staffId) {
        localStorage.removeItem(key);
        setFavoriteStaffId(null);
        notify("Favourite stylist removed.");
        return;
      }

      localStorage.setItem(key, String(staffId));
      setFavoriteStaffId(staffId);
      notify("Favourite stylist saved.");
    } catch {
      setErrorMsg("Could not save your favourite stylist in this browser. Please try again.");
    }
  };

  const handlePurchaseGiftCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      const created = await api.purchaseGiftCard(gcRecipient, gcAmount);
      setGiftCards((prev) => [created, ...prev]);
      setGcRecipient("");
      notify(`Gift voucher ${created.code} issued for ${created.recipient_email}.`);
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
        `${res.code}: ${formatCurrency(res.remaining_balance)} remaining of ${formatCurrency(res.initial_balance)}`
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
      notify("Thank you — your review was submitted.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not submit review");
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center text-sm text-[#6B5D54]">
        Loading LUMIÈRE Client Portal...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-16 animate-editorial-enter">
        <div className="bg-[#FAF7F2] border border-[#E2D8CD] rounded-[32px] p-8 sm:p-10 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C6A77B] font-semibold">
              LUMIÈRE Private Access
            </p>
            <h1 className="font-editorial text-3xl text-[#252321]">
              {authMode === "login" ? "Client Portal Sign In" : "Create LUMIÈRE Profile"}
            </h1>
            <p className="text-sm text-[#6B5D54]">
              View linked specialist appointments, loyalty points, consultation notes, and book Women&apos;s &amp; Men&apos;s experiences.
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
                <label className="block text-xs uppercase tracking-wider text-[#6B5D54] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#C6A77B]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6B5D54] mb-1">Phone or Email</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number"
                className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#C6A77B]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6B5D54] mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create your own password"
                className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#C6A77B]"
              />
            </div>

            {authMode === "register" && (
              <label className="flex items-center gap-2 text-xs text-[#6B5D54] cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="accent-[#C6A77B]"
                />
                Receive seasonal invitations &amp; LUMIÈRE Privé updates
              </label>
            )}

            <button
              type="submit"
              className="w-full bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-semibold uppercase tracking-[0.14em] py-4 rounded-full transition-colors cursor-pointer"
            >
              {authMode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          <div className="text-center text-xs text-[#6B5D54]">
            {authMode === "login" ? (
              <button
                type="button"
                onClick={() => setAuthMode("register")}
                className="underline hover:text-[#252321] cursor-pointer"
              >
                New guest? Create your Client Portal account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="underline hover:text-[#252321] cursor-pointer"
              >
                Already registered? Sign in
              </button>
            )}
          </div>

          <div className="pt-5 border-t border-[#E2D8CD] space-y-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#9A7B56] text-center font-medium">
              Quick Demo Client
            </p>
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setPhone("riya@client.in");
                setPassword("ClientPass!23");
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F3EDE4] hover:bg-[#E6D6D0] text-[#252321] text-xs font-medium cursor-pointer"
            >
              Fill Demo Client (riya@client.in)
            </button>
            <p className="text-center text-[11px] text-[#6B5D54]">
              Salon team?{" "}
              <Link to="/admin" className="underline text-[#9A7B56] hover:text-[#252321] font-medium">
                Open Admin Portal
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const favoriteStylist = staff.find((member) => member.id === favoriteStaffId) ?? null;
  const recentHistory = [...past]
    .sort((a, b) => new Date(b.start_at).getTime() - new Date(a.start_at).getTime())
    .slice(0, 3);
  const recentNotifications = [...bookings]
    .sort((a, b) => new Date(b.start_at).getTime() - new Date(a.start_at).getTime())
    .slice(0, 8);

  return (
    <div className="min-h-screen bg-[#F3EDE4] text-[#252321] flex">
      {mobile && (
        <div className="fixed inset-0 z-40 bg-[#252321]/35 lg:hidden" onClick={() => setMobile(false)} />
      )}

      {/* Espresso Client Portal Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 z-50 h-screen w-[272px] shrink-0 bg-[#3D302C] text-[#F3EDE4] flex flex-col transition-transform ${
          mobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-7 pt-7 pb-6 border-b border-white/10 flex items-center justify-between">
          <div>
            <Link to="/" className="font-editorial text-[26px] tracking-[.22em] block">
              LUMIÈRE
            </Link>
            <p className="text-[9px] uppercase tracking-[.3em] text-[#C6A77B] mt-1">
              Private client portal
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobile(false)}
            className="lg:hidden text-white/60 hover:text-white"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-5 flex-1 overflow-y-auto">
          <p className="text-[9px] tracking-[.22em] text-white/35 mb-3">CLIENT MENU</p>
          {LINKS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setActive(item.label);
                setMobile(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[12px] text-left transition mb-1 cursor-pointer ${
                active === item.label
                  ? "bg-[#C6A77B] text-[#252321] font-medium"
                  : "text-white/70 hover:bg-white/8 hover:text-white"
              }`}
            >
              <item.icon size={16} />
              {item.label}
              {item.label === "My Appointments" && upcoming.length > 0 && (
                <span className="ml-auto text-[10px] rounded-full bg-[#E6D6D0] text-[#3D302C] px-1.5 font-semibold">
                  {upcoming.length}
                </span>
              )}
            </button>
          ))}

          {(user.role === "admin" || user.role === "staff") && (
            <Link
              to="/admin"
              className="mt-4 w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#252321] text-[#C6A77B] text-xs font-semibold uppercase tracking-wider"
            >
              <ShieldCheck size={15} /> Open Admin Portal
            </Link>
          )}
        </div>

        <div className="p-5 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#E6D6D0] text-[#3D302C] grid place-items-center font-editorial font-semibold">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{user.name}</p>
              <p className="text-[10px] text-[#C6A77B]">
                LUMIÈRE Privé · {loyalty?.tier || "Ivory"}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] text-white/65">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-[#C6A77B]">
              <ArrowLeft size={12} /> Website
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 hover:text-[#C6A77B] cursor-pointer"
            >
              <LogOut size={12} /> Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Portal Canvas */}
      <main className="flex-1 min-w-0">
        <header className="h-[82px] px-5 sm:px-8 lg:px-12 flex items-center justify-between border-b border-[#E2D8CD] bg-[#F3EDE4]/90 backdrop-blur sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden p-2 rounded-xl bg-white/70"
              onClick={() => setMobile(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <div>
              <p className="text-[10px] uppercase tracking-[.2em] text-[#9A7B56]">Your private sanctuary</p>
              <h1 className="font-editorial text-2xl sm:text-[28px]">
                Welcome back, {user.name.split(" ")[0]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/men-services"
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] px-4 py-2 rounded-full bg-[#252321] text-[#C6A77B] hover:bg-[#3D302C]"
            >
              Men&apos;s Services
            </Link>
            <Link
              to="/services?experience=women"
              className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] px-4 py-2 rounded-full border border-[#D8CBBE] bg-white/70 text-[#252321] hover:border-[#C6A77B]"
            >
              Women&apos;s Services
            </Link>
            <div className="w-9 h-9 rounded-full bg-[#E6D6D0] grid place-items-center text-xs font-semibold">
              {initials}
            </div>
          </div>
        </header>

        <div className="px-5 sm:px-8 lg:px-12 py-7 max-w-[1380px] mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[.18em] text-[#9A7B56]">LUMIÈRE Privé</p>
              <h2 className="font-editorial text-4xl mt-1">{active}</h2>
              <p className="text-sm text-[#786B62] mt-1">
                Your considered beauty &amp; grooming rituals, all in one place.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActive("Book an Appointment")}
                className="bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] rounded-full px-5 py-3 text-xs font-semibold inline-flex gap-2 items-center transition-colors cursor-pointer"
              >
                <Plus size={15} /> Quick Book Appointment
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          {/* TAB: CLIENT DASHBOARD */}
          {active === "Client Dashboard" && (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div className="col-span-2 bg-[#3D302C] text-[#F3EDE4] rounded-[24px] p-6 min-h-[178px] relative overflow-hidden">
                  <div className="relative z-10">
                    <p className="text-[10px] uppercase tracking-[.18em] text-[#E6D6D0]/70">
                      Next Appointment
                    </p>
                    {nextAppt ? (
                      <>
                        <p className="font-editorial text-3xl mt-3">
                          {nextAppt.service_names.join(" + ")}
                        </p>
                        <p className="text-xs text-[#E6D6D0]/80 mt-2">
                          {new Date(nextAppt.start_at).toLocaleString("en-IN", {
                            dateStyle: "full",
                            timeStyle: "short",
                          })}{" "}
                          · with {nextAppt.staff_name}
                        </p>
                        <button
                          type="button"
                          onClick={() => setActive("My Appointments")}
                          className="mt-5 text-xs text-[#C6A77B] inline-flex gap-1 items-center cursor-pointer"
                        >
                          Manage booking <ChevronRight size={13} />
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="font-editorial text-2xl mt-3">No upcoming visit scheduled</p>
                        <button
                          type="button"
                          onClick={() => setActive("Book an Appointment")}
                          className="mt-5 text-xs text-[#C6A77B] inline-flex gap-1 items-center cursor-pointer"
                        >
                          Reserve Women&apos;s or Men&apos;s experience <ChevronRight size={13} />
                        </button>
                      </>
                    )}
                  </div>
                  <Sparkles className="absolute -right-4 -bottom-7 w-40 h-40 text-[#C6A77B]/15" strokeWidth={1} />
                </div>

                <div className="bg-white/75 border border-[#E2D8CD] rounded-[24px] p-5">
                  <Scissors size={18} className="text-[#9A7B56]" />
                  <p className="text-[10px] uppercase tracking-[.15em] text-[#8E7968] mt-5">
                    Total Visits
                  </p>
                  <p className="font-editorial text-4xl mt-1">{bookings.length}</p>
                  <p className="text-[10px] text-[#8E7968] mt-1">{upcoming.length} upcoming</p>
                </div>

                <div className="bg-white/75 border border-[#E2D8CD] rounded-[24px] p-5">
                  <Award size={18} className="text-[#9A7B56]" />
                  <p className="text-[10px] uppercase tracking-[.15em] text-[#8E7968] mt-5">
                    Loyalty Points
                  </p>
                  <p className="font-editorial text-4xl mt-1">{loyalty?.total_points ?? 0}</p>
                  <p className="text-[10px] text-[#8E7968] mt-1">
                    {loyalty?.next_tier
                      ? `${loyalty.points_to_next_tier} pts to ${loyalty.next_tier}`
                      : loyalty?.tier || "Ivory Tier"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-4">
                <section className="bg-white/75 border border-[#E2D8CD] rounded-[24px] p-5 sm:p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">
                        Your Next Ritual
                      </p>
                      <h3 className="font-editorial text-2xl mt-1">
                        {nextAppt
                          ? new Date(nextAppt.start_at).toLocaleDateString("en-IN", {
                              weekday: "long",
                              day: "numeric",
                              month: "long",
                            })
                          : "Ready when you are"}
                      </h3>
                    </div>
                    {nextAppt && (
                      <span className="rounded-full bg-[#E4EFE4] text-[#2E6F40] px-3 py-1 text-[10px] uppercase">
                        {nextAppt.status}
                      </span>
                    )}
                  </div>

                  {nextAppt ? (
                    <>
                      <div className="grid sm:grid-cols-3 gap-4 mt-7 pt-5 border-t border-[#EEE6DE]">
                        <div>
                          <p className="text-[10px] uppercase tracking-[.14em] text-[#8E7968]">Time</p>
                          <p className="text-sm mt-1 font-medium">
                            {new Date(nextAppt.start_at).toLocaleTimeString("en-IN", {
                              timeStyle: "short",
                            })}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-[.14em] text-[#8E7968]">
                            Linked Specialist
                          </p>
                          <p className="text-sm mt-1 font-medium">{nextAppt.staff_name}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-[.14em] text-[#8E7968]">Total</p>
                          <p className="text-sm mt-1 font-medium">
                            {formatCurrency(nextAppt.total_price)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-6">
                        <a
                          href={`/api/bookings/${nextAppt.id}/ics`}
                          download={`${nextAppt.booking_ref}.ics`}
                          className="rounded-full bg-[#252321] text-white px-4 py-2.5 text-xs inline-flex items-center gap-1.5"
                        >
                          <Download size={13} /> Calendar (.ics)
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleTarget(nextAppt);
                            setRescheduleDate(nextAppt.start_at.slice(0, 10));
                            setRescheduleStaffId(nextAppt.staff_id);
                          }}
                          className="rounded-full border border-[#D8CBBE] px-4 py-2.5 text-xs cursor-pointer"
                        >
                          Reschedule / Change Specialist
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="mt-6 flex flex-wrap gap-3">
                      <Link
                        to="/book?experience=women"
                        className="rounded-full bg-[#252321] text-[#F3EDE4] px-5 py-2.5 text-xs"
                      >
                        Book Women&apos;s Experience
                      </Link>
                      <Link
                        to="/book?experience=men"
                        className="rounded-full bg-[#C6A77B] text-[#252321] font-medium px-5 py-2.5 text-xs"
                      >
                        Book Men&apos;s Experience
                      </Link>
                    </div>
                  )}
                </section>

                <section className="bg-white/75 border border-[#E2D8CD] rounded-[24px] p-5 sm:p-6">
                  <div className="flex justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">
                        A little something for you
                      </p>
                      <h3 className="font-editorial text-2xl mt-1">Exclusive Offers</h3>
                    </div>
                    <Gift size={19} className="text-[#9A7B56]" />
                  </div>
                  {SALON_THEME.offers.slice(0, 1).map((offer) => (
                    <div key={offer.title} className="rounded-2xl bg-[#E6D6D0] p-4 mt-6">
                      <p className="text-[10px] uppercase tracking-[.14em] text-[#8D6A45]">
                        {offer.tag}
                      </p>
                      <p className="font-editorial text-xl mt-2">{offer.title}</p>
                      <p className="text-xs text-[#6B5D54] mt-1">{offer.subtitle}</p>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setActive(SALON_THEME.offers[0]?.ctaPath === "/book"
                        ? "Book an Appointment"
                        : "Offers & Discounts")
                    }
                    className="text-xs text-[#8D6A45] mt-5 cursor-pointer"
                  >
                    {SALON_THEME.offers[0]?.ctaLabel || "Browse offers"}
                  </button>
                </section>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <section className="bg-white/75 border border-[#E2D8CD] rounded-[24px] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">
                        Your visits
                      </p>
                      <h3 className="font-editorial text-2xl mt-1">Booking History</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActive("Booking History")}
                      className="text-xs text-[#8D6A45] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {recentHistory.length > 0 ? (
                    <div className="mt-4 divide-y divide-[#EEE6DE]">
                      {recentHistory.map((booking) => (
                        <div key={booking.id} className="py-3 first:pt-0 last:pb-0">
                          <p className="text-sm font-medium">{booking.service_names.join(" + ")}</p>
                          <p className="text-xs text-[#8E7968] mt-1">
                            {new Date(booking.start_at).toLocaleDateString("en-IN")} · {booking.staff_name}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#6B5D54] mt-4">
                      Your completed and previous appointments will appear here.
                    </p>
                  )}
                </section>

                <section className="bg-white/75 border border-[#E2D8CD] rounded-[24px] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">
                        Your preferred specialist
                      </p>
                      <h3 className="font-editorial text-2xl mt-1">Favourite Stylist</h3>
                    </div>
                    <Heart size={19} className="text-[#9A7B56]" />
                  </div>
                  {favoriteStylist ? (
                    <div className="flex items-center gap-4 mt-5">
                      <img
                        src={favoriteStylist.avatar_url || "/images/stylist-1.jpg"}
                        alt={favoriteStylist.name}
                        className="w-16 h-16 rounded-2xl object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-medium">{favoriteStylist.name}</p>
                        <p className="text-xs text-[#8E7968] mt-1">{favoriteStylist.specialty}</p>
                        <button
                          type="button"
                          onClick={() => setActive("Favourite Stylist")}
                          className="text-xs text-[#8D6A45] mt-2 hover:underline cursor-pointer"
                        >
                          Manage favourite
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-[#6B5D54] mt-4">
                      Choose a stylist you love and keep them close for your next visit.
                    </p>
                  )}
                  {!favoriteStylist && (
                    <button
                      type="button"
                      onClick={() => setActive("Favourite Stylist")}
                      className="text-xs text-[#8D6A45] mt-3 hover:underline cursor-pointer"
                    >
                      Choose a favourite
                    </button>
                  )}
                </section>
              </div>
            </>
          )}

          {/* TAB: BOOK AN APPOINTMENT (REAL LINKED UNISEX BOOKING) */}
          {active === "Book an Appointment" && (
            <PortalBookingFlow
              user={user}
              services={services}
              staff={staff}
              onBooked={async (created) => {
                notify(`Booked ${created.booking_ref} with ${created.staff_name}!`);
                await loadPortalData();
                setActive("My Appointments");
              }}
              onError={(msg) => setErrorMsg(msg)}
            />
          )}

          {/* TAB: MY APPOINTMENTS */}
          {active === "My Appointments" && (
            <div className="space-y-4">
              {upcoming.length === 0 ? (
                <div className="p-8 rounded-[24px] bg-white/75 border border-[#E2D8CD] text-sm text-[#6B5D54]">
                  No upcoming appointments scheduled.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {upcoming.map((ap) => (
                    <div
                      key={ap.id}
                      className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-6 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-mono uppercase tracking-wider text-[#9A7B56]">
                            {ap.booking_ref}
                          </span>
                          <h3 className="font-editorial text-2xl mt-0.5">
                            {ap.service_names.join(" + ")}
                          </h3>
                          <p className="text-xs text-[#6B5D54] mt-1">
                            Linked Specialist: <strong className="text-[#252321]">{ap.staff_name}</strong>
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-[11px] uppercase tracking-wider bg-[#E4EFE4] text-[#2E6F40] font-medium">
                          {ap.status}
                        </span>
                      </div>

                      <div className="text-sm flex items-center justify-between pt-3 border-t border-[#EEE6DE]">
                        <span>
                          {new Date(ap.start_at).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                        <span className="font-semibold">{formatCurrency(ap.total_price)}</span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <a
                          href={`/api/bookings/${ap.id}/ics`}
                          download={`${ap.booking_ref}.ics`}
                          className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-full border border-[#E2D8CD] hover:border-[#C6A77B]"
                        >
                          <Download size={13} /> .ics
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleTarget(ap);
                            setRescheduleDate(ap.start_at.slice(0, 10));
                            setRescheduleStaffId(ap.staff_id);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-full border border-[#E2D8CD] hover:border-[#C6A77B] cursor-pointer"
                        >
                          <RefreshCw size={13} /> Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(ap.id)}
                          className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-full border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <XCircle size={13} /> Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: BOOKING HISTORY */}
          {active === "Booking History" && (
            <div className="space-y-3">
              {past.length === 0 ? (
                <div className="p-8 rounded-[24px] bg-white/75 border border-[#E2D8CD] text-sm text-[#6B5D54]">
                  No past appointments yet.
                </div>
              ) : (
                past.map((ap) => (
                  <div
                    key={ap.id}
                    className="bg-white/85 border border-[#E2D8CD] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-mono text-[#9A7B56]">{ap.booking_ref}</p>
                      <p className="font-editorial text-xl">
                        {ap.service_names.join(" + ")} ·{" "}
                        <span className="text-sm font-sans text-[#6B5D54]">with {ap.staff_name}</span>
                      </p>
                      <p className="text-xs text-[#6B5D54] mt-0.5">
                        {new Date(ap.start_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold">{formatCurrency(ap.total_price)}</span>
                      <span className="px-3 py-1 rounded-full text-[11px] uppercase bg-[#F3EDE4] text-[#6B5D54]">
                        {ap.status}
                      </span>
                      {ap.status === "completed" && (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(ap)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#9A7B56] hover:underline cursor-pointer"
                        >
                          <Star size={14} /> Leave Review
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB: MY PROFILE */}
          {/* TAB: MY PAYMENTS */}
          {active === "My Payments" && (
            <section className="bg-white/85 border border-[#E2D8CD] rounded-[24px] overflow-hidden">
              <div className="p-6 border-b border-[#EEE6DE]"><p className="text-[10px] uppercase tracking-[.16em] text-[#9A7B56]">Private payment history</p><h3 className="font-editorial text-3xl mt-1">My Payments</h3><p className="text-sm text-[#6B5D54] mt-1">Receipts and payment status for your LUMIÈRE appointments.</p></div>
              <div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[760px]"><thead className="bg-[#F3EDE4] text-[#8E7968] uppercase tracking-[.12em] text-[9px]"><tr><th className="px-6 py-3">Transaction</th><th className="px-6 py-3">Appointment</th><th className="px-6 py-3">Method</th><th className="px-6 py-3">Amount</th><th className="px-6 py-3">Status</th><th className="px-6 py-3">Receipt</th></tr></thead><tbody>{bookings.map((ap) => <tr key={ap.id} className="border-t border-[#EEE6DE]"><td className="px-6 py-4 font-mono text-[#9A7B56]">{ap.payment?.provider_reference || `PAY-${ap.id.toString().padStart(6, "0")}`}</td><td className="px-6 py-4"><p className="font-medium">{ap.booking_ref}</p><p className="text-[10px] text-[#8E7968]">{ap.service_names.join(" + ")}</p></td><td className="px-6 py-4">{ap.payment?.provider_reference?.startsWith("RZP") ? "Online" : "QR at salon"}</td><td className="px-6 py-4 font-semibold">{formatCurrency(ap.total_price)}</td><td className="px-6 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] uppercase ${ap.payment?.status === "paid" ? "bg-[#E4EFE4] text-[#2E6F40]" : "bg-[#F4E5DF] text-[#9C665A]"}`}>{ap.payment?.status || "pending"}</span></td><td className="px-6 py-4"><button type="button" onClick={() => notify("Receipt download will be available after backend payment confirmation.")} className="text-[#8D6A45] underline underline-offset-4">Download</button></td></tr>)}</tbody></table></div>
              {bookings.length === 0 && <div className="p-10 text-center text-sm text-[#6B5D54]">Your payment history will appear here after your first appointment.</div>}
            </section>
          )}

          {/* TAB: MY PROFILE */}
          {active === "My Profile" && (
            <div className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-7 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#F3EDE4]">
                  <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Name</p>
                  <p className="font-medium mt-1 text-sm">{user.name}</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F3EDE4]">
                  <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Email</p>
                  <p className="font-medium mt-1 text-sm">{user.email}</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-editorial text-2xl">Style &amp; Consultation Profile</h3>
                  <p className="text-sm text-[#6B5D54]">
                    Shared with your linked specialist prior to your session.
                  </p>
                </div>
                <Link
                  to="/consultation"
                  className="inline-flex items-center gap-2 bg-[#252321] text-[#F3EDE4] text-xs uppercase tracking-[0.14em] px-6 py-3 rounded-full"
                >
                  <Sparkles size={14} /> Update Quiz
                </Link>
              </div>
              {quiz && (quiz.hair_type || quiz.skin_type || quiz.desired_look) ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 rounded-2xl bg-[#F3EDE4]">
                    <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Hair Type</p>
                    <p className="font-medium mt-1 text-sm">{quiz.hair_type || "—"}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#F3EDE4]">
                    <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Skin Type</p>
                    <p className="font-medium mt-1 text-sm">{quiz.skin_type || "—"}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#F3EDE4]">
                    <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Desired Look</p>
                    <p className="font-medium mt-1 text-sm">{quiz.desired_look || "—"}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#F3EDE4]">
                    <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">Concerns</p>
                    <p className="font-medium mt-1 text-sm">
                      {quiz.concerns.length ? quiz.concerns.join(", ") : "None noted"}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#6B5D54]">
                  Complete the 60-second consultation quiz to personalize your recommendations.
                </p>
              )}
            </div>
          )}

          {/* TAB: FAVOURITE STYLIST */}
          {active === "Favourite Stylist" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {staff.map((member) => (
                <div
                  key={member.id}
                  className="bg-white/85 border border-[#E2D8CD] rounded-[24px] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/4.2] overflow-hidden bg-[#E6D6D0]">
                    <img
                      src={member.avatar_url || "/images/stylist-1.jpg"}
                      alt={member.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#C6A77B] font-semibold">
                        {member.gender === "male" ? "Men's Specialist" : "Women's Specialist"}
                      </p>
                      <h3 className="font-editorial text-2xl mt-1">{member.name}</h3>
                      <p className="text-xs text-[#6B5D54] mt-1">{member.specialty}</p>
                    </div>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => handleToggleFavoriteStylist(member.id)}
                        className={`w-full inline-flex justify-center items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] py-3 rounded-full border transition-colors cursor-pointer ${
                          favoriteStaffId === member.id
                            ? "bg-[#F4E5DF] text-[#9C665A] border-[#E2C8BE]"
                            : "border-[#D8CBBE] text-[#6B5D54]"
                        }`}
                      >
                        <Heart size={14} fill={favoriteStaffId === member.id ? "currentColor" : "none"} />
                        {favoriteStaffId === member.id ? "Remove Favourite" : "Set as Favourite"}
                      </button>
                      <Link
                        to={`/book?experience=${member.gender === "male" ? "men" : "women"}&stylist=${member.id}`}
                        className="text-center block bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-semibold uppercase tracking-[0.14em] py-3 rounded-full transition-colors"
                      >
                        Book with {member.name.split(" ")[0]}
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB: LOYALTY REWARDS */}
          {active === "Loyalty Rewards" && loyalty && (
            <div className="space-y-6">
              <div className="bg-[#252321] text-[#F3EDE4] rounded-[24px] p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#C6A77B]">LUMIÈRE Privé Tier</p>
                  <h3 className="font-editorial text-4xl mt-1">{loyalty.tier}</h3>
                  <p className="text-sm text-[#E6D6D0]/80 mt-2">
                    {loyalty.next_tier
                      ? `${loyalty.points_to_next_tier} points away from ${loyalty.next_tier}`
                      : "Highest Atelier Privé tier unlocked."}
                  </p>
                </div>
                <div className="md:text-right">
                  <p className="text-xs uppercase tracking-wider text-[#E6D6D0]/70">Balance</p>
                  <p className="font-editorial text-5xl text-[#C6A77B] mt-1">
                    {loyalty.total_points} pts
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {REWARDS.map((r) => (
                  <div
                    key={r.name}
                    className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-6 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <span className="text-xs uppercase tracking-wider text-[#9A7B56] font-semibold">
                        {r.points} Points
                      </span>
                      <h4 className="font-editorial text-xl mt-1">{r.name}</h4>
                    </div>
                    <button
                      type="button"
                      disabled={loyalty.total_points < r.points}
                      onClick={() => handleRedeem(r.points, r.name)}
                      className="w-full bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] text-xs font-semibold uppercase tracking-[0.12em] py-3 rounded-full disabled:opacity-35 cursor-pointer transition-colors"
                    >
                      Redeem Reward
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: OFFERS & DISCOUNTS (GIFT CARDS) */}
          {active === "Offers & Discounts" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-4">
                {SALON_THEME.offers.map((offer) => (
                  <article
                    key={offer.title}
                    className="bg-[#252321] text-[#F3EDE4] rounded-[24px] p-6 flex flex-col items-start"
                  >
                    <p className="text-[10px] uppercase tracking-[.16em] text-[#C6A77B]">
                      {offer.tag}
                    </p>
                    <h3 className="font-editorial text-2xl mt-2">{offer.title}</h3>
                    <p className="text-sm text-white/70 mt-2 flex-1">{offer.subtitle}</p>
                    {offer.code && (
                      <p className="text-xs font-mono text-[#C6A77B] mt-3">{offer.code}</p>
                    )}
                    <Link
                      to={offer.ctaPath}
                      className="inline-flex mt-5 bg-[#C6A77B] text-[#252321] rounded-full px-5 py-2.5 text-xs font-semibold"
                    >
                      {offer.ctaLabel}
                    </Link>
                  </article>
                ))}
              </div>
              <div className="lg:col-span-5 space-y-5">
                <form
                  onSubmit={handlePurchaseGiftCard}
                  className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-6 space-y-4"
                >
                  <h3 className="font-editorial text-2xl">Send Digital Gift Card</h3>
                  <input
                    type="email"
                    required
                    value={gcRecipient}
                    onChange={(e) => setGcRecipient(e.target.value)}
                    placeholder="Recipient email"
                    className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-3 text-sm"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    {[1000, 2500, 5000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setGcAmount(amt)}
                        className={`py-2.5 rounded-xl border text-xs font-medium cursor-pointer ${
                          gcAmount === amt
                            ? "bg-[#252321] text-[#F3EDE4] border-[#252321]"
                            : "border-[#E2D8CD]"
                        }`}
                      >
                        {formatCurrency(amt)}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-[#C6A77B] hover:bg-[#252321] text-[#252321] hover:text-[#F3EDE4] text-xs font-semibold uppercase tracking-[0.14em] py-3.5 rounded-full cursor-pointer transition-colors"
                  >
                    Issue Gift Voucher
                  </button>
                </form>

                <form
                  onSubmit={handleCheckBalance}
                  className="bg-[#FAF7F2] border border-[#E2D8CD] rounded-[24px] p-6 space-y-3"
                >
                  <h4 className="font-editorial text-xl">Check Voucher Balance</h4>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={gcCheckCode}
                      onChange={(e) => setGcCheckCode(e.target.value)}
                      placeholder="GFT-LUXE-2026"
                      className="flex-1 rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm uppercase"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#252321] text-[#F3EDE4] text-xs uppercase cursor-pointer"
                    >
                      Check
                    </button>
                  </div>
                  {gcCheckResult && <p className="text-xs font-medium">{gcCheckResult}</p>}
                </form>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
                {giftCards.map((gc) => (
                  <div key={gc.id} className="bg-[#252321] text-[#F3EDE4] rounded-[24px] p-6 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase tracking-wider text-[#C6A77B]">
                        LUMIÈRE Gift Card
                      </span>
                      <span className="font-mono text-xs bg-[#3D302C] px-2.5 py-1 rounded">
                        {gc.code}
                      </span>
                    </div>
                    <p className="font-editorial text-3xl">{formatCurrency(gc.remaining_balance)}</p>
                    <p className="text-xs text-white/65">For: {gc.recipient_email}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: NOTIFICATIONS */}
          {active === "Notifications" && (
            <div className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-7 space-y-4">
              <div>
                <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">Your account updates</p>
                <h3 className="font-editorial text-2xl mt-1">Notifications</h3>
              </div>
              {recentNotifications.length > 0 ? (
                <div className="divide-y divide-[#EEE6DE]">
                  {recentNotifications.map((booking) => (
                    <article key={booking.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap justify-between gap-2">
                          <p className="text-sm font-medium">
                            {BOOKING_NOTIFICATION_COPY[booking.status]} ({booking.booking_ref})
                          </p>
                        <span className="text-[10px] uppercase text-[#8D6A45]">{booking.status}</span>
                      </div>
                      <p className="text-xs text-[#6B5D54] mt-1">
                        {booking.service_names.join(" + ")} · {new Date(booking.start_at).toLocaleDateString("en-IN")}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#6B5D54]">You&apos;re all caught up. New appointment updates will appear here.</p>
              )}
            </div>
          )}

          {/* TAB: HELP & SUPPORT */}
          {active === "Help & Support" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-7 space-y-4">
                <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">We&apos;re here to help</p>
                <h3 className="font-editorial text-2xl">Contact the Concierge</h3>
                <a className="block text-sm text-[#6B5D54] hover:text-[#9A7B56]" href={`tel:${SALON_THEME.contact.phone}`}>
                  Phone: {SALON_THEME.contact.phone}
                </a>
                <a
                  className="block text-sm text-[#6B5D54] hover:text-[#9A7B56]"
                  href={`https://wa.me/${SALON_THEME.contact.whatsapp.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp: {SALON_THEME.contact.whatsapp}
                </a>
                <a className="block text-sm text-[#6B5D54] hover:text-[#9A7B56]" href={`mailto:${SALON_THEME.contact.email}`}>
                  Email: {SALON_THEME.contact.email}
                </a>
                <p className="text-xs text-[#8E7968]">
                  {SALON_THEME.contact.addressLine1}, {SALON_THEME.contact.addressLine2}
                </p>
              </section>
              <section className="bg-white/85 border border-[#E2D8CD] rounded-[24px] p-7 space-y-4">
                <p className="text-[11px] uppercase tracking-[.16em] text-[#8E7968]">Quick answers</p>
                <h3 className="font-editorial text-2xl">Help &amp; Support</h3>
                <div>
                  <p className="text-sm font-medium">How do I change an appointment?</p>
                  <p className="text-xs text-[#6B5D54] mt-1">Open My Appointments and choose Reschedule on the booking.</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Where can I see past visits?</p>
                  <p className="text-xs text-[#6B5D54] mt-1">Your completed appointments are available under Booking History.</p>
                </div>
                <div>
                  <p className="text-sm font-medium">How do loyalty rewards work?</p>
                  <p className="text-xs text-[#6B5D54] mt-1">View your current points and available rewards in Loyalty Rewards.</p>
                </div>
                <Link to="/book" className="inline-flex text-xs text-[#8D6A45] underline underline-offset-4">
                  Book an appointment
                </Link>
              </section>
            </div>
          )}
        </div>
      </main>

      {/* Reschedule Modal (with Specialist linking) */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-[#252321]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2D8CD] rounded-3xl max-w-md w-full p-7 space-y-5">
            <h3 className="font-editorial text-2xl">
              Reschedule {rescheduleTarget.booking_ref}
            </h3>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6B5D54] mb-1.5">
                Preferred Specialist
              </label>
              <select
                value={rescheduleStaffId ?? ""}
                onChange={(e) => {
                  setRescheduleStaffId(e.target.value ? Number(e.target.value) : null);
                  setSelectedNewSlot("");
                }}
                className="w-full rounded-xl border border-[#E2D8CD] px-4 py-2.5 text-sm bg-white"
              >
                <option value="">Any Available Specialist</option>
                {staff
                  .filter((st) => st.service_ids.includes(rescheduleTarget.service_id))
                  .map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} — {st.specialty}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6B5D54] mb-1.5">
                Select New Date
              </label>
              <input
                type="date"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full rounded-xl border border-[#E2D8CD] px-4 py-2.5 text-sm"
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
                      ? "bg-[#252321] text-white border-[#252321]"
                      : "border-[#E2D8CD] hover:border-[#C6A77B]"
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
                className="px-5 py-2.5 rounded-full text-xs uppercase tracking-wider border border-[#E2D8CD] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedNewSlot}
                onClick={handleConfirmReschedule}
                className="px-6 py-2.5 rounded-full text-xs uppercase tracking-wider bg-[#252321] text-[#F3EDE4] disabled:opacity-40 cursor-pointer"
              >
                Save New Time
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-[#252321]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white border border-[#E2D8CD] rounded-3xl max-w-md w-full p-7 space-y-5"
          >
            <h3 className="font-editorial text-2xl">Share Your Experience</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${
                      n <= reviewRating ? "fill-[#C6A77B] text-[#C6A77B]" : "text-[#E2D8CD]"
                    }`}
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
              className="w-full rounded-xl border border-[#E2D8CD] p-3 text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-[#6B5D54] cursor-pointer">
              <input
                type="checkbox"
                checked={reviewConsentGallery}
                onChange={(e) => setReviewConsentGallery(e.target.checked)}
                className="accent-[#C6A77B]"
              />
              Consent to feature my review in the LUMIÈRE Gallery
            </label>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-5 py-2.5 rounded-full text-xs uppercase border border-[#E2D8CD] cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full text-xs uppercase bg-[#252321] text-[#F3EDE4] cursor-pointer"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[70] bg-[#252321] text-[#F3EDE4] rounded-2xl px-5 py-3 text-xs shadow-xl flex items-center gap-2 border border-[#C6A77B]/40">
          <Sparkles size={15} className="text-[#C6A77B]" />
          {toast}
        </div>
      )}
    </div>
  );
}

/**
 * Embedded Unisex Booking Flow inside the LUMIÈRE Client Portal
 * Connects directly to the shared availability, specialist assignment, and booking engine.
 */
function PortalBookingFlow({
  user,
  services,
  staff,
  onBooked,
  onError,
}: {
  user: { name: string; email: string };
  services: Service[];
  staff: StaffMember[];
  onBooked: (b: Booking) => void;
  onError: (msg: string) => void;
}) {
  const [step, setStep] = useState(1);
  const [experience, setExperience] = useState<"women" | "men">("women");
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);
  const [dateStr, setDateStr] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [phone, setPhone] = useState("9820144120");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const expServices = useMemo(
    () =>
      services.filter((s) => {
        const g = (s.gender || "women").toLowerCase();
        return g === experience || g === "unisex";
      }),
    [services, experience]
  );

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  const eligibleStaff = useMemo(() => {
    if (!selectedServiceId) return [];
    const cert = staff.filter((m) => m.service_ids.includes(selectedServiceId));
    if (experience === "men") {
      const male = cert.filter((m) => m.gender === "male" || m.gender === "unisex");
      return male.length ? male : cert;
    }
    return cert;
  }, [staff, selectedServiceId, experience]);

  useEffect(() => {
    if (step !== 4 || !selectedServiceId || !dateStr) return;
    setSelectedSlot(null);
    api
      .getAvailableSlots(dateStr, [selectedServiceId], selectedStaffId)
      .then(setSlots)
      .catch(() => setSlots([]));
  }, [step, selectedServiceId, selectedStaffId, dateStr]);

  const handleConfirm = async () => {
    if (!selectedServiceId || !selectedSlot) return;
    setSubmitting(true);
    onError("");
    try {
      const created = await api.createBooking({
        service_ids: [selectedServiceId],
        staff_id: selectedStaffId ?? selectedSlot.staff_id,
        start_at: selectedSlot.start_at,
        customer_name: user.name,
        customer_phone: phone.trim() || "9820144120",
        customer_email: user.email,
        consultation_notes: notes,
        consultation_quiz: null,
        reminder_consent: true,
        marketing_consent: false,
        gift_card_code: null,
        pay_now: false,
      });
      setStep(1);
      setSelectedServiceId(null);
      setSelectedStaffId(null);
      setSelectedSlot(null);
      onBooked(created);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  const steps = ["Experience", "Service", "Specialist", "Date & Time", "Confirm"];

  return (
    <section className="bg-white/80 border border-[#E2D8CD] rounded-[24px] p-5 sm:p-8">
      <div className="flex items-center justify-between gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s} className="flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`w-7 h-7 rounded-full grid place-items-center text-xs ${
                  step > i + 1
                    ? "bg-[#C6A77B] text-[#252321]"
                    : step === i + 1
                    ? "bg-[#252321] text-white"
                    : "bg-[#F3EDE4] text-[#8E7968]"
                }`}
              >
                {i + 1}
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[.12em] text-[#8E7968]">
                {s}
              </span>
            </div>
            <div className={`h-1 mt-3 rounded-full ${step > i ? "bg-[#C6A77B]" : "bg-[#EDE5DD]"}`} />
          </div>
        ))}
      </div>

      <div className="max-w-3xl mx-auto py-2 space-y-6">
        {step === 1 && (
          <>
            <p className="text-[11px] uppercase tracking-[.16em] text-[#9A7B56]">
              Step 1 · Choose Your Experience
            </p>
            <h3 className="font-editorial text-3xl">What are you in the mood for?</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setExperience("women");
                  setSelectedServiceId(null);
                  setStep(2);
                }}
                className="text-left rounded-[20px] p-6 bg-[#E6D6D0] text-[#252321] hover:-translate-y-1 transition cursor-pointer"
              >
                <Sparkles className="text-[#8D6A45]" />
                <p className="font-editorial text-2xl mt-10">Women&apos;s Services</p>
                <p className="text-xs text-[#6B5D54] mt-1">Hair, skin, nails &amp; couture rituals</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExperience("men");
                  setSelectedServiceId(null);
                  setStep(2);
                }}
                className="text-left rounded-[20px] p-6 bg-[#252321] text-[#F3EDE4] hover:-translate-y-1 transition cursor-pointer"
              >
                <Scissors className="text-[#C6A77B]" />
                <p className="font-editorial text-2xl mt-10">Men&apos;s Services</p>
                <p className="text-xs text-white/70 mt-1">Precision cuts, beard styling &amp; grooming</p>
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-3xl">
                {experience === "men" ? "Select Men's Service" : "Select Women's Service"}
              </h3>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs text-[#8D6A45] cursor-pointer"
              >
                ← Change Experience
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
              {expServices.map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => {
                    setSelectedServiceId(svc.id);
                    setSelectedStaffId(null);
                    setStep(3);
                  }}
                  className="flex items-center justify-between text-left rounded-2xl border border-[#E2D8CD] bg-white px-4 py-3.5 hover:border-[#C6A77B] cursor-pointer"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#9A7B56]">{svc.category}</p>
                    <p className="font-medium text-sm truncate">{svc.name}</p>
                    <p className="text-xs text-[#6B5D54]">
                      {formatCurrency(svc.price)} · {svc.duration_minutes} min
                    </p>
                  </div>
                  <ChevronRight size={16} className="text-[#9A7B56] shrink-0" />
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && selectedService && (
          <>
            <h3 className="font-editorial text-3xl">Choose Specialist for {selectedService.name}</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedStaffId(null);
                  setStep(4);
                }}
                className="p-4 rounded-2xl border border-[#E2D8CD] bg-[#FAF7F2] text-left hover:border-[#C6A77B] cursor-pointer"
              >
                <p className="font-medium text-sm">Any Available Specialist</p>
                <p className="text-xs text-[#6B5D54] mt-0.5">Maximum slot flexibility</p>
              </button>
              {eligibleStaff.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setSelectedStaffId(st.id);
                    setStep(4);
                  }}
                  className="p-4 rounded-2xl border border-[#E2D8CD] bg-white text-left hover:border-[#C6A77B] flex items-center gap-3 cursor-pointer"
                >
                  <img
                    src={st.avatar_url || "/images/stylist-1.jpg"}
                    alt={st.name}
                    className="w-10 h-10 rounded-full object-cover object-top"
                  />
                  <div>
                    <p className="font-medium text-sm">{st.name}</p>
                    <p className="text-xs text-[#9A7B56]">{st.specialty}</p>
                  </div>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setStep(2)} className="text-xs text-[#8D6A45] cursor-pointer">
              ← Back
            </button>
          </>
        )}

        {step === 4 && (
          <>
            <h3 className="font-editorial text-3xl">Select Date &amp; Available Time</h3>
            <input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
            />
            {slots.length === 0 ? (
              <p className="text-sm text-[#6B5D54]">No open slots on this date. Please select another day.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {slots.map((slot) => (
                  <button
                    key={slot.start_at}
                    type="button"
                    onClick={() => {
                      setSelectedSlot(slot);
                      setStep(5);
                    }}
                    className="p-3 rounded-xl border border-[#E2D8CD] bg-white hover:border-[#C6A77B] text-left cursor-pointer"
                  >
                    <p className="text-xs font-semibold">{slot.label}</p>
                    <p className="text-[11px] text-[#6B5D54] truncate">with {slot.staff_name}</p>
                  </button>
                ))}
              </div>
            )}
            <button type="button" onClick={() => setStep(3)} className="text-xs text-[#8D6A45] cursor-pointer">
              ← Back
            </button>
          </>
        )}

        {step === 5 && selectedService && selectedSlot && (
          <div className="space-y-4">
            <h3 className="font-editorial text-3xl">Confirm Appointment</h3>
            <div className="rounded-2xl bg-[#F3EDE4] p-5 space-y-2 text-sm">
              <p>
                <strong>Service:</strong> {selectedService.name} ({selectedService.duration_minutes} min)
              </p>
              <p>
                <strong>Linked Specialist:</strong> {selectedSlot.staff_name}
              </p>
              <p>
                <strong>Date &amp; Time:</strong> {dateStr} · {selectedSlot.label}
              </p>
              <p>
                <strong>Price (GST Inclusive):</strong> {formatCurrency(selectedService.price)}
              </p>
            </div>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contact phone number"
              className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
            />
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional styling / grooming notes..."
              className="w-full rounded-xl border border-[#E2D8CD] bg-white px-4 py-2.5 text-sm"
            />
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setStep(4)} className="text-xs text-[#8D6A45] cursor-pointer">
                ← Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirm}
                className="bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321] rounded-full px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer transition-colors"
              >
                {submitting ? "Linking & Confirming..." : "Confirm Appointment"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
