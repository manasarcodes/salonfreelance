import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Gift,
  Scissors,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { formatCurrency } from "../config/theme";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import {
  translateCategory,
  translateQuizOption,
  translateServiceDescription,
  translateServiceName,
  translateStaffMember,
} from "../i18n/translations";
import { api } from "../lib/api";
import type {
  AvailableSlot,
  Booking,
  CancellationPolicy,
  ConsultationQuizPayload,
  DayAvailabilitySummary,
  Service,
  StaffMember,
} from "../types/salon";
import { QUIZ_STORAGE_KEY } from "./ConsultationQuizPage";

const STEPS = [
  "Services",
  "Stylist",
  "Date",
  "Time Slot",
  "Details",
  "Review",
  "Confirmed",
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WOMEN_CATS = ["All", "Hair", "Skin", "Nails", "Makeup"];
const MEN_CATS = ["All", "Hair Services", "Beard & Grooming", "Skin & Facial", "Premium Packages"];

export function BookingPage() {
  const { user } = useAuth();
  const { lang, isKn, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [experience, setExperience] = useState<"women" | "men" | null>(() => {
    const exp = searchParams.get("experience");
    if (exp === "women" || exp === "men") return exp;
    return null;
  });
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState("All");

  const [step, setStep] = useState(1);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [policy, setPolicy] = useState<CancellationPolicy | null>(null);

  // Selections
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null); // null = Any Available
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });
  const [calendarDays, setCalendarDays] = useState<DayAvailabilitySummary[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>("");
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);

  // Customer details
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [consultationNotes, setConsultationNotes] = useState("");
  const [attachQuiz, setAttachQuiz] = useState(true);
  const [savedQuiz, setSavedQuiz] = useState<ConsultationQuizPayload | null>(null);
  const [reminderConsent, setReminderConsent] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);

  // Gift Card & Payment
  const [giftCardCode, setGiftCardCode] = useState("");
  const [giftCardInfo, setGiftCardInfo] = useState<{ valid: boolean; balance: number; message: string } | null>(null);
  const [payNow, setPayNow] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  // Initial catalog + query pre-fill
  useEffect(() => {
    Promise.all([api.getServices(), api.getStaff(), api.getCancellationPolicy()]).then(
      ([svcs, stf, pol]) => {
        setServices(svcs);
        setStaff(stf);
        setPolicy(pol);

        const expParam = searchParams.get("experience");
        const qService = Number(searchParams.get("service"));
        const qStylist = Number(searchParams.get("stylist"));

        if (qService) {
          const matchedSvc = svcs.find((s) => s.id === qService);
          if (matchedSvc) {
            setSelectedServiceIds([qService]);
            if (expParam === "men" || expParam === "women") {
              setExperience(expParam);
            } else {
              setExperience(matchedSvc.gender === "men" ? "men" : "women");
            }
            setStep(2);
          }
        } else if (expParam === "men" || expParam === "women") {
          setExperience(expParam);
        }

        if (qStylist) {
          const matchedStf = stf.find((s) => s.id === qStylist);
          if (matchedStf) {
            setSelectedStaffId(qStylist);
            if (!expParam && !qService) {
              setExperience(matchedStf.gender === "male" ? "men" : "women");
            }
          }
        }
      }
    );

    const localQuiz = localStorage.getItem(QUIZ_STORAGE_KEY);
    if (localQuiz) {
      try {
        setSavedQuiz(JSON.parse(localQuiz));
      } catch {
        // ignore
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
      api
        .getMyQuiz()
        .then((q) => {
          if (q.hair_type || q.skin_type || q.desired_look) {
            setSavedQuiz({
              hair_type: q.hair_type,
              skin_type: q.skin_type,
              desired_look: q.desired_look,
              concerns: q.concerns,
              preferred_categories: q.preferred_categories,
              notes: q.notes,
            });
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const experienceServices = useMemo(() => {
    if (!experience) return services;
    return services.filter((s) => {
      const g = (s.gender || "women").toLowerCase();
      return g === experience || g === "unisex";
    });
  }, [services, experience]);

  const visibleServices = useMemo(() => {
    if (serviceCategoryFilter === "All") return experienceServices;
    return experienceServices.filter(
      (s) => s.category.toLowerCase() === serviceCategoryFilter.toLowerCase()
    );
  }, [experienceServices, serviceCategoryFilter]);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const totalPrice = useMemo(
    () => selectedServices.reduce((acc, s) => acc + Number(s.price), 0),
    [selectedServices]
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.duration_minutes, 0),
    [selectedServices]
  );

  const eligibleStaff = useMemo(() => {
    const certified =
      selectedServiceIds.length === 0
        ? staff
        : staff.filter((member) =>
            selectedServiceIds.every((sid) => member.service_ids.includes(sid))
          );

    if (experience === "men") {
      const maleCertified = certified.filter(
        (m) => m.gender === "male" || m.gender === "unisex"
      );
      return maleCertified.length ? maleCertified : certified;
    }
    if (experience === "women") {
      // Preserve Women's booking compatibility while preferring female/unisex specialists for women's services
      return certified;
    }
    return certified;
  }, [staff, selectedServiceIds, experience]);

  // Fetch month calendar availability whenever entering Step 3 or month changes
  useEffect(() => {
    if (step !== 3 || selectedServiceIds.length === 0) return;
    setCalendarLoading(true);
    api
      .getCalendarAvailability(
        calendarMonth.year,
        calendarMonth.month,
        selectedServiceIds,
        selectedStaffId
      )
      .then((days) => {
        setCalendarDays(days);
      })
      .finally(() => setCalendarLoading(false));
  }, [step, calendarMonth, selectedServiceIds, selectedStaffId]);

  // Fetch real-time time slots when date changes
  useEffect(() => {
    if (!selectedDate || selectedServiceIds.length === 0) return;
    setSlotsLoading(true);
    setSelectedSlot(null);
    api
      .getAvailableSlots(selectedDate, selectedServiceIds, selectedStaffId)
      .then(setSlots)
      .finally(() => setSlotsLoading(false));
  }, [selectedDate, selectedServiceIds, selectedStaffId]);

  const selectExperience = (exp: "women" | "men") => {
    setExperience(exp);
    setServiceCategoryFilter("All");
    setSelectedServiceIds([]);
    setSelectedStaffId(null);
    setSelectedDate("");
    setSelectedSlot(null);
    setStep(1);
    setSearchParams({ experience: exp });
  };

  const resetExperience = () => {
    setExperience(null);
    setServiceCategoryFilter("All");
    setSelectedServiceIds([]);
    setSelectedStaffId(null);
    setSelectedDate("");
    setSelectedSlot(null);
    setStep(1);
    setSearchParams({});
  };

  const toggleService = (id: number) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setSelectedDate("");
    setSelectedSlot(null);
  };

  const handleCheckGiftCard = async () => {
    if (!giftCardCode.trim()) return;
    try {
      const gc = await api.checkGiftCardBalance(giftCardCode.trim());
      if (!gc.active || Number(gc.remaining_balance) <= 0) {
        setGiftCardInfo({ valid: false, balance: 0, message: "Gift card is inactive or empty." });
      } else {
        setGiftCardInfo({
          valid: true,
          balance: Number(gc.remaining_balance),
          message: `Applied up to ${formatCurrency(gc.remaining_balance)} balance.`,
        });
      }
    } catch {
      setGiftCardInfo({ valid: false, balance: 0, message: "Gift card code not found." });
    }
  };

  const handleConfirmBooking = async () => {
    if (!selectedSlot) return;
    setSubmitting(true);
    setError("");
    try {
      const booking = await api.createBooking({
        service_ids: selectedServiceIds,
        staff_id: selectedStaffId,
        start_at: selectedSlot.start_at,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_email: customerEmail.trim(),
        consultation_notes: consultationNotes.trim(),
        consultation_quiz: attachQuiz && savedQuiz ? savedQuiz : null,
        reminder_consent: reminderConsent,
        marketing_consent: marketingConsent,
        gift_card_code: giftCardInfo?.valid ? giftCardCode.trim().toUpperCase() : null,
        pay_now: payNow,
      });

      if (payNow && booking.payment && booking.payment.status === "pending") {
        const verified = await api.verifyPayment(booking.id, booking.payment.provider_reference);
        booking.payment = verified;
      }

      setConfirmedBooking(booking);
      setStep(7);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete reservation");
    } finally {
      setSubmitting(false);
    }
  };

  // Calendar grid padding (Monday=0 .. Sunday=6)
  const firstDayOffset = useMemo(() => {
    const first = new Date(calendarMonth.year, calendarMonth.month - 1, 1);
    return (first.getDay() + 6) % 7;
  }, [calendarMonth]);

  const monthTitle = useMemo(() => {
    return new Date(calendarMonth.year, calendarMonth.month - 1, 1).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
  }, [calendarMonth]);

  const shiftMonth = (delta: number) => {
    setCalendarMonth((prev) => {
      const d = new Date(prev.year, prev.month - 1 + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    });
  };

  const estimatedAfterGift = Math.max(
    0,
    totalPrice - (giftCardInfo?.valid ? giftCardInfo.balance : 0)
  );

  const isMenMode = experience === "men";

  // 1. CHOOSE YOUR EXPERIENCE SCREEN (shown before entering booking steps)
  if (!experience) {
    return (
      <div className="max-w-[1280px] mx-auto px-6 py-12 lg:py-20 animate-editorial-enter">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <p className="text-xs uppercase tracking-[0.26em] text-[#C6A77B] font-semibold">
            {isKn ? "ಲುಮಿಯೆರ್ ಬುಕಿಂಗ್ ಕನ್ಸೀರ್ಜ್" : "LUMIÈRE Reservation Concierge"}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#252321]">
            {isKn ? "ನಿಮ್ಮ ಅನುಭವವನ್ನು ಆರಿಸಿ" : "Choose Your Experience"}
          </h1>
          <p className="text-sm sm:text-base text-[#3D302C]/80">
            {isKn
              ? "ನಿರ್ದಿಷ್ಟ ಸೇವೆಗಳು, ಮೀಸಲಾದ ತಜ್ಞರು ಮತ್ತು ರಿಯಲ್-ಟೈಮ್ ಸೂಟ್ ಲಭ್ಯತೆಯನ್ನು ಅನ್ವೇಷಿಸಲು ನಿಮ್ಮ ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ."
              : "Select your sanctuary to explore tailored services, dedicated specialists, and real-time suite availability."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* CARD 1 — WOMEN */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => selectExperience("women")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                selectExperience("women");
              }
            }}
            className="group relative rounded-[32px] overflow-hidden border border-[#C6A77B]/40 bg-[#FAF7F2] shadow-lg editorial-card-hover cursor-pointer flex flex-col min-h-[540px]"
          >
            <div className="relative h-72 sm:h-80 overflow-hidden bg-[#E6D6D0]">
              <img
                src="/images/hero-women.jpg"
                alt={t.servicesPage.expWomen}
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#FAF7F2] via-transparent to-[#252321]/15" />
              <span className="absolute top-5 left-5 bg-[#F3EDE4]/95 backdrop-blur-md text-[#3D302C] text-[10px] uppercase tracking-[0.2em] font-semibold px-4 py-1.5 rounded-full border border-[#C6A77B]/45">
                {t.portalPage.forHerSuite}
              </span>
            </div>

            <div className="p-8 sm:p-10 flex-1 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#252321]">
                  {t.servicesPage.expWomen}
                </h2>
                <p className="text-sm sm:text-base text-[#3D302C]/80 leading-relaxed">
                  {isKn
                    ? "ನಮ್ಮ ವಿಶೇಷ ಕೂದಲು, ತ್ವಚೆ ಮತ್ತು ಸ್ಟೈಲಿಂಗ್ ಸೇವೆಗಳೊಂದಿಗೆ ನಿಮ್ಮ ಸೌಂದರ್ಯವನ್ನು ಅನ್ವೇಷಿಸಿ."
                    : "Discover your beauty with our signature hair, skin and styling services."}
                </p>
              </div>

              <div>
                <span className="inline-flex items-center justify-center gap-3 w-full sm:w-auto bg-[#252321] group-hover:bg-[#C6A77B] text-[#F3EDE4] group-hover:text-[#252321] text-xs font-semibold uppercase tracking-[0.16em] px-8 py-4 rounded-full transition-colors duration-300">
                  {t.home.exploreWomensServices}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </div>

          {/* CARD 2 — MEN */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => selectExperience("men")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                selectExperience("men");
              }
            }}
            className="group relative rounded-[32px] overflow-hidden border border-[#C6A77B]/45 bg-[#252321] text-[#F3EDE4] shadow-xl editorial-card-hover cursor-pointer flex flex-col min-h-[540px]"
          >
            <div className="relative h-72 sm:h-80 overflow-hidden bg-[#1D1B19]">
              <img
                src="/images/hero-men.jpg"
                alt={t.servicesPage.expMen}
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#252321] via-transparent to-[#252321]/20" />
              <span className="absolute top-5 left-5 bg-[#252321]/90 backdrop-blur-md text-[#C6A77B] text-[10px] uppercase tracking-[0.2em] font-semibold px-4 py-1.5 rounded-full border border-[#C6A77B]/45">
                {t.portalPage.forHimAtelier}
              </span>
            </div>

            <div className="p-8 sm:p-10 flex-1 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#F3EDE4]">
                  {t.servicesPage.expMen}
                </h2>
                <p className="text-sm sm:text-base text-[#F3EDE4]/75 leading-relaxed">
                  {isKn
                    ? "ನಿಖರ ಹೇರ್‌ಕಟ್‌ಗಳು, ಪರಿಣತ ಗ್ರೂಮಿಂಗ್ ಮತ್ತು ವೈಯಕ್ತಿಕ ಆರೈಕೆ."
                    : "Precision haircuts, expert grooming and personalised care."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center justify-center gap-3 w-full sm:w-auto bg-[#C6A77B] group-hover:bg-[#F3EDE4] text-[#252321] text-xs font-semibold uppercase tracking-[0.16em] px-8 py-4 rounded-full transition-colors duration-300">
                  {t.home.exploreMensServices}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen transition-colors duration-500 ${
        isMenMode ? "bg-[#252321] text-[#F3EDE4]" : "bg-[#F3EDE4] text-[#252321]"
      }`}
    >
      <div className="max-w-5xl mx-auto px-6 py-12 lg:py-16 animate-editorial-enter">
        {/* Header */}
        <div className="text-center space-y-3 mb-10">
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetExperience}
              className={`inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] px-4 py-1.5 rounded-full border transition-colors cursor-pointer ${
                isMenMode
                  ? "border-[#C6A77B]/40 text-[#C6A77B] hover:bg-[#3D302C]"
                  : "border-[#3D302C]/20 text-[#3D302C] hover:border-[#C6A77B]"
              }`}
            >
              <ArrowLeft className="w-3 h-3" /> {isKn ? "ಅನುಭವ ಬದಲಿಸಿ" : "Change Experience"}
            </button>
            <span className="text-xs uppercase tracking-[0.22em] text-[#C6A77B] font-semibold">
              {isMenMode ? t.footer.mensAtelier : t.home.womenEyebrow}
            </span>
          </div>
          <h1
            className={`font-editorial text-4xl sm:text-5xl font-medium ${
              isMenMode ? "text-[#F3EDE4]" : "text-[#252321]"
            }`}
          >
            {isMenMode
              ? isKn
                ? "ಪುರುಷರ ಅನುಭವ ಬುಕ್ ಮಾಡಿ"
                : "Book Men's Experience"
              : isKn
              ? "ನಿಮ್ಮ ಅನುಭವವನ್ನು ಕಾಯ್ದಿರಿಸಿ"
              : "Reserve Your Experience"}
          </h1>
        </div>

        {/* 7-Step Stepper */}
        <div className="mb-10 overflow-x-auto pb-2">
          <div className="flex items-center justify-between min-w-[640px] gap-2">
            {t.bookingPage.steps.map((label, idx) => {
              const num = idx + 1;
              const active = step === num;
              const done = step > num;
              return (
                <div key={label} className="flex items-center flex-1 last:flex-none">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                        done
                          ? "bg-[#C6A77B] text-[#252321]"
                          : active
                          ? isMenMode
                            ? "bg-[#F3EDE4] text-[#252321]"
                            : "bg-[#252321] text-[#F3EDE4]"
                          : isMenMode
                          ? "bg-[#3D302C] text-[#F3EDE4]/60"
                          : "bg-[#E6D6D0]/70 text-[#3D302C]/70"
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : num}
                    </div>
                    <span
                      className={`text-xs uppercase tracking-[0.1em] whitespace-nowrap ${
                        active
                          ? isMenMode
                            ? "font-semibold text-[#F3EDE4]"
                            : "font-semibold text-[#252321]"
                          : isMenMode
                          ? "text-[#F3EDE4]/55"
                          : "text-[#3D302C]/65"
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`h-px flex-1 mx-3 ${
                        done
                          ? "bg-[#C6A77B]"
                          : isMenMode
                          ? "bg-[#3D302C]"
                          : "bg-[#3D302C]/15"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div
          className={`rounded-3xl p-6 sm:p-10 shadow-sm border ${
            isMenMode
              ? "bg-[#3D302C]/35 border-[#C6A77B]/25 text-[#F3EDE4]"
              : "bg-[#FAF7F2] border-[#3D302C]/15 text-[#252321]"
          }`}
        >
          {/* STEP 1: Select Service(s) */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-editorial text-2xl">
                    1. {isMenMode
                      ? isKn
                        ? "ಪುರುಷರ ಗ್ರೂಮಿಂಗ್ ಸೇವೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ"
                        : "Select Men's Grooming Service(s)"
                      : isKn
                      ? "ಸೇವೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ"
                      : "Select Treatment(s)"}
                  </h2>
                  <p className={`text-sm ${isMenMode ? "text-[#F3EDE4]/70" : "text-[#3D302C]/75"}`}>
                    {isKn
                      ? "ಒಂದೇ ಭೇಟಿಯಲ್ಲಿ ಒಂದನ್ನು ಆರಿಸಿ ಅಥವಾ ಹಲವು ಸೇವೆಗಳನ್ನು ಸಂಯೋಜಿಸಿ."
                      : "Choose one or combine multiple rituals in a single visit."}
                  </p>
                </div>
                {selectedServices.length > 0 && (
                  <div
                    className={`text-sm font-medium px-4 py-2 rounded-full border ${
                      isMenMode
                        ? "bg-[#252321] border-[#C6A77B]/45 text-[#C6A77B]"
                        : "bg-[#F3EDE4] border-[#3D302C]/15 text-[#252321]"
                    }`}
                  >
                    {selectedServices.length} {isKn ? "ಆಯ್ಕೆಯಾಗಿದೆ" : "selected"} · {totalDuration} {t.home.minSuffix} · {formatCurrency(totalPrice)}
                  </div>
                )}
              </div>

              {/* Category Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-current/10">
                <div className="flex flex-wrap gap-2">
                  {(isMenMode ? MEN_CATS : WOMEN_CATS).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setServiceCategoryFilter(cat)}
                      className={`px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                        serviceCategoryFilter === cat
                          ? isMenMode
                            ? "bg-[#C6A77B] text-[#252321]"
                            : "bg-[#252321] text-[#F3EDE4]"
                          : isMenMode
                          ? "bg-[#252321]/60 text-[#F3EDE4]/75 hover:text-[#F3EDE4]"
                          : "bg-white border border-[#3D302C]/12 text-[#3D302C]/80 hover:border-[#C6A77B]"
                      }`}
                    >
                      {translateCategory(cat, lang)}
                    </button>
                  ))}
                </div>
                {isMenMode && (
                  <Link
                    to="/men-services"
                    className="text-xs uppercase tracking-[0.14em] text-[#C6A77B] hover:underline"
                  >
                    {isKn ? "ಪುರುಷರ ಸಂಪೂರ್ಣ ಮೆನು ನೋಡಿ →" : "View Editorial Men's Menu →"}
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleServices.map((svc) => {
                  const isSelected = selectedServiceIds.includes(svc.id);
                  const displayName = translateServiceName(svc.name, lang);
                  const displayDesc = translateServiceDescription(svc.name, svc.description, lang);
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => toggleService(svc.id)}
                      className={`text-left p-5 rounded-2xl border transition-all flex items-start gap-4 cursor-pointer ${
                        isSelected
                          ? isMenMode
                            ? "border-[#C6A77B] bg-[#252321] ring-1 ring-[#C6A77B]"
                            : "border-[#C6A77B] bg-[#E6D6D0]/45 ring-1 ring-[#C6A77B]"
                          : isMenMode
                          ? "border-[#F3EDE4]/15 bg-[#252321]/50 hover:border-[#C6A77B]/60"
                          : "border-[#3D302C]/12 bg-white hover:border-[#C6A77B]/70"
                      }`}
                    >
                      <img
                        src={svc.image_url || (isMenMode ? "/images/men-haircut.jpg" : "/images/service-hair.jpg")}
                        alt={displayName}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase tracking-[0.18em] text-[#C6A77B] font-semibold">
                            {translateCategory(svc.category, lang)}
                          </span>
                          <span className="text-sm font-semibold">{formatCurrency(svc.price)}</span>
                        </div>
                        <p className="font-editorial text-lg mt-0.5">{displayName}</p>
                        <p className={`text-xs line-clamp-1 mt-0.5 ${isMenMode ? "text-[#F3EDE4]/65" : "text-[#3D302C]/70"}`}>
                          {displayDesc}
                        </p>
                        <p className={`text-xs flex items-center gap-1 mt-1.5 ${isMenMode ? "text-[#F3EDE4]/70" : "text-[#3D302C]/75"}`}>
                          <Clock className="w-3 h-3 text-[#C6A77B]" />
                          {svc.duration_minutes} {t.home.minSuffix}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end pt-4 border-t border-current/10">
                <button
                  type="button"
                  disabled={selectedServiceIds.length === 0}
                  onClick={() => setStep(2)}
                  className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer ${
                    isMenMode
                      ? "bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321]"
                      : "bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321]"
                  }`}
                >
                  {isKn ? "ಸ್ಟೈಲಿಸ್ಟ್ ಆಯ್ಕೆಮಾಡಿ" : "Choose Stylist"} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Choose Stylist */}
          {step === 2 && (
            <div className="space-y-6">
              {/* Selected Service & Price Summary Pill */}
              {selectedServices.length > 0 && (
                <div
                  className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                    isMenMode
                      ? "bg-[#252321] border-[#C6A77B]/35"
                      : "bg-[#F3EDE4] border-[#3D302C]/15"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Scissors className="w-4 h-4 text-[#C6A77B] shrink-0" />
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#C6A77B] font-semibold">
                        {isKn ? "ಆಯ್ಕೆಮಾಡಿದ ಸೇವೆ ಮತ್ತು ದರ" : "Selected Service & Price"}
                      </p>
                      <p className="font-editorial text-lg">
                        {selectedServices.map((s) => translateServiceName(s.name, lang)).join(" + ")} ·{" "}
                        <span className="font-sans text-sm font-semibold">
                          {formatCurrency(totalPrice)} ({totalDuration} {t.home.minSuffix})
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs uppercase tracking-[0.14em] text-[#C6A77B] hover:underline cursor-pointer"
                  >
                    {isKn ? "ಸೇವೆ ಬದಲಿಸಿ" : "Change Service"}
                  </button>
                </div>
              )}

              <div>
                <h2 className="font-editorial text-2xl">
                  2. {isMenMode
                    ? isKn
                      ? "ಆದ್ಯತೆಯ ಪುರುಷ ಸ್ಟೈಲಿಸ್ಟ್ ಆಯ್ಕೆಮಾಡಿ"
                      : "Choose Preferred Male Stylist"
                    : isKn
                    ? "ನಿಮ್ಮ ತಜ್ಞರನ್ನು ಆಯ್ಕೆಮಾಡಿ"
                    : "Choose Your Specialist"}
                </h2>
                <p className={`text-sm ${isMenMode ? "text-[#F3EDE4]/70" : "text-[#3D302C]/75"}`}>
                  {isKn
                    ? `ಆಯ್ದ ಎಲ್ಲಾ ಸೇವೆಗಳಿಗೆ ಪ್ರಮಾಣೀಕೃತ ತಜ್ಞರನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ (${eligibleStaff.length} ಲಭ್ಯ).`
                    : `Showing ${isMenMode ? "men's grooming directors" : "artists"} certified for all selected services (${eligibleStaff.length} available).`}
                </p>
              </div>

              {eligibleStaff.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#3D302C]/20 border border-[#C6A77B]/30 text-sm">
                  {isKn
                    ? "ಆಯ್ದ ಎಲ್ಲಾ ಸೇವೆಗಳನ್ನು ಒಟ್ಟಿಗೆ ನೀಡುವ ಒಬ್ಬರೇ ತಜ್ಞರು ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಹಿಂದಕ್ಕೆ ಹೋಗಿ ಪ್ರತ್ಯೇಕವಾಗಿ ಬುಕ್ ಮಾಡಿ."
                    : "No single specialist performs that exact combination together. Please go back and book them as separate sessions."}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStaffId(null);
                      setSelectedDate("");
                      setSelectedSlot(null);
                    }}
                    className={`text-left p-5 rounded-2xl border transition-all flex items-center gap-4 cursor-pointer ${
                      selectedStaffId === null
                        ? isMenMode
                          ? "border-[#C6A77B] bg-[#252321] ring-1 ring-[#C6A77B]"
                          : "border-[#C6A77B] bg-[#E6D6D0]/45 ring-1 ring-[#C6A77B]"
                        : isMenMode
                        ? "border-[#F3EDE4]/15 bg-[#252321]/45 hover:border-[#C6A77B]/60"
                        : "border-[#3D302C]/12 bg-white hover:border-[#C6A77B]/70"
                    }`}
                  >
                    <div className="w-14 h-14 rounded-full bg-[#252321] text-[#F3EDE4] border border-[#C6A77B]/40 flex items-center justify-center shrink-0">
                      <Sparkles className="w-6 h-6 text-[#C6A77B]" />
                    </div>
                    <div>
                      <p className="font-editorial text-lg">{t.bookingPage.anyAvailableStylist}</p>
                      <p className={`text-xs mt-0.5 ${isMenMode ? "text-[#F3EDE4]/65" : "text-[#3D302C]/70"}`}>
                        {t.bookingPage.anyAvailableDesc}
                      </p>
                    </div>
                  </button>

                  {eligibleStaff.map((member) => {
                    const tr = translateStaffMember(member.name, member.specialty, member.bio, lang);
                    return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        setSelectedStaffId(member.id);
                        setSelectedDate("");
                        setSelectedSlot(null);
                      }}
                      className={`text-left p-5 rounded-2xl border transition-all flex items-center gap-4 cursor-pointer ${
                        selectedStaffId === member.id
                          ? isMenMode
                            ? "border-[#C6A77B] bg-[#252321] ring-1 ring-[#C6A77B]"
                            : "border-[#C6A77B] bg-[#E6D6D0]/45 ring-1 ring-[#C6A77B]"
                          : isMenMode
                          ? "border-[#F3EDE4]/15 bg-[#252321]/45 hover:border-[#C6A77B]/60"
                          : "border-[#3D302C]/12 bg-white hover:border-[#C6A77B]/70"
                      }`}
                    >
                      <img
                        src={member.avatar_url || "/images/stylist-1.jpg"}
                        alt={tr.name}
                        className="w-14 h-14 rounded-full object-cover object-top border border-[#C6A77B]/40 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-editorial text-lg">{tr.name}</p>
                        <p className="text-xs text-[#C6A77B] truncate">{tr.specialty}</p>
                      </div>
                    </button>
                  );
                  })}
                </div>
              )}

              <div className="flex justify-between pt-4 border-t border-current/10">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> {t.bookingPage.back}
                </button>
                <button
                  type="button"
                  disabled={eligibleStaff.length === 0}
                  onClick={() => setStep(3)}
                  className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer ${
                    isMenMode
                      ? "bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321]"
                      : "bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321]"
                  }`}
                >
                  {isKn ? "ದಿನಾಂಕ ಆಯ್ಕೆಮಾಡಿ" : "Choose Date"} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Choose Date */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-editorial text-2xl">3. {t.bookingPage.selectDateTitle}</h2>
                  <p className={`text-sm ${isMenMode ? "text-[#F3EDE4]/70" : "text-[#3D302C]/75"}`}>
                    {t.bookingPage.selectDateSub}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    className="p-2 rounded-full border border-current/20 hover:border-[#C6A77B] cursor-pointer"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-editorial text-lg min-w-[150px] text-center">{monthTitle}</span>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    className="p-2 rounded-full border border-current/20 hover:border-[#C6A77B] cursor-pointer"
                    aria-label="Next month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {calendarLoading ? (
                <div className="h-64 rounded-2xl bg-current/10 animate-pulse" />
              ) : (
                <div>
                  <div className="grid grid-cols-7 gap-2 text-center text-[11px] uppercase tracking-[0.14em] opacity-70 mb-2">
                    {(isKn ? ["ಸೋಮ", "ಮಂಗಳ", "ಬುಧ", "ಗುರು", "ಶುಕ್ರ", "ಶನಿ", "ಭಾನು"] : WEEKDAYS).map((wd) => (
                      <div key={wd} className="py-2">{wd}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {Array.from({ length: firstDayOffset }).map((_, idx) => (
                      <div key={`empty-${idx}`} />
                    ))}
                    {calendarDays.map((day) => {
                      const dayNum = Number(day.date.split("-")[2]);
                      const isSelected = selectedDate === day.date;
                      return (
                        <button
                          key={day.date}
                          type="button"
                          disabled={!day.has_slots}
                          onClick={() => setSelectedDate(day.date)}
                          className={`p-3 rounded-2xl border text-center transition-all ${
                            !day.has_slots
                              ? "opacity-35 border-transparent cursor-not-allowed line-through"
                              : isSelected
                              ? isMenMode
                                ? "bg-[#C6A77B] text-[#252321] border-[#C6A77B] cursor-pointer"
                                : "bg-[#252321] text-[#F3EDE4] border-[#252321] cursor-pointer"
                              : isMenMode
                              ? "bg-[#252321]/60 border-[#F3EDE4]/15 hover:border-[#C6A77B] text-[#F3EDE4] cursor-pointer"
                              : "bg-white border-[#3D302C]/12 hover:border-[#C6A77B] text-[#252321] cursor-pointer"
                          }`}
                        >
                          <div className="text-sm font-medium">{dayNum}</div>
                          <div
                            className={`text-[10px] mt-0.5 ${
                              isSelected
                                ? isMenMode
                                  ? "text-[#252321]"
                                  : "text-[#C6A77B]"
                                : "text-[#C6A77B]"
                            }`}
                          >
                            {day.has_slots ? `${day.slot_count} ${isKn ? "ಸ್ಲಾಟ್‌ಗಳು" : "slots"}` : t.bookingPage.sundayClosed}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-4 border-t border-current/10">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> {t.bookingPage.back}
                </button>
                <button
                  type="button"
                  disabled={!selectedDate}
                  onClick={() => setStep(4)}
                  className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer ${
                    isMenMode
                      ? "bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321]"
                      : "bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321]"
                  }`}
                >
                  {t.bookingPage.selectTimeTitle} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Choose Time Slot */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-editorial text-2xl">4. {t.bookingPage.selectTimeTitle}</h2>
                <p className={`text-sm ${isMenMode ? "text-[#F3EDE4]/70" : "text-[#3D302C]/75"}`}>
                  {isKn
                    ? `${selectedDate} ದಿನಾಂಕದ ಲಭ್ಯವಿರುವ ಸಮಯ (${totalDuration} ನಿಮಿಷದ ಸೆಷನ್).`
                    : `Real-time availability for ${selectedDate} (${totalDuration} min session).`}
                </p>
              </div>

              {slotsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <div key={i} className="h-14 rounded-xl bg-current/10 animate-pulse" />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-current/15">
                  <p className="font-editorial text-xl">{t.bookingPage.noSlotsAvailable}</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {slots.map((slot) => {
                    const active = selectedSlot?.start_at === slot.start_at;
                    const staffFirst = translateStaffMember(slot.staff_name, "", "", lang).firstName;
                    return (
                      <button
                        key={slot.start_at}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          active
                            ? isMenMode
                              ? "bg-[#C6A77B] text-[#252321] border-[#C6A77B]"
                              : "bg-[#252321] text-[#F3EDE4] border-[#252321]"
                            : isMenMode
                            ? "bg-[#252321]/60 border-[#F3EDE4]/15 hover:border-[#C6A77B]"
                            : "bg-white border-[#3D302C]/12 hover:border-[#C6A77B]"
                        }`}
                      >
                        <p className="text-sm font-semibold">{slot.label}</p>
                        <p
                          className={`text-[11px] mt-0.5 truncate ${
                            active ? "opacity-85" : "opacity-65"
                          }`}
                        >
                          {isKn ? `${staffFirst} ಅವರೊಂದಿಗೆ` : `with ${staffFirst}`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-between pt-4 border-t border-current/10">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> {t.bookingPage.back}
                </button>
                <button
                  type="button"
                  disabled={!selectedSlot}
                  onClick={() => setStep(5)}
                  className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer ${
                    isMenMode
                      ? "bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321]"
                      : "bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321]"
                  }`}
                >
                  {t.bookingPage.yourDetailsTitle} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Customer Details + Consultation Profile */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-editorial text-2xl">5. {t.bookingPage.yourDetailsTitle}</h2>
                <p className={`text-sm ${isMenMode ? "text-[#F3EDE4]/70" : "text-[#3D302C]/75"}`}>
                  {isKn
                    ? "ನಿಮ್ಮ ಕ್ಯಾಲೆಂಡರ್ ಆಹ್ವಾನ ಮತ್ತು ಆಗಮನದ ಟಿಪ್ಪಣಿಗಳನ್ನು ಎಲ್ಲಿಗೆ ಕಳುಹಿಸಬೇಕು ಎಂದು ದೃಢೀಕರಿಸಿ."
                    : "Confirm where we should send your calendar invite and arrival notes."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] opacity-75 mb-1.5">
                    {t.common.fullName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={isMenMode ? "Arjun Mehta" : "Riya Sen"}
                    className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none focus:border-[#C6A77B] ${
                      isMenMode
                        ? "bg-[#252321] border-[#F3EDE4]/20 text-[#F3EDE4]"
                        : "bg-white border-[#3D302C]/15 text-[#252321]"
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] opacity-75 mb-1.5">
                    {isKn ? "ಮೊಬೈಲ್ / ವಾಟ್ಸಾಪ್ *" : "Mobile / WhatsApp *"}
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98201 44120"
                    className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none focus:border-[#C6A77B] ${
                      isMenMode
                        ? "bg-[#252321] border-[#F3EDE4]/20 text-[#F3EDE4]"
                        : "bg-white border-[#3D302C]/15 text-[#252321]"
                    }`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-[0.12em] opacity-75 mb-1.5">
                    {t.common.email} *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder={isMenMode ? "arjun@client.in" : "riya@client.in"}
                    className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none focus:border-[#C6A77B] ${
                      isMenMode
                        ? "bg-[#252321] border-[#F3EDE4]/20 text-[#F3EDE4]"
                        : "bg-white border-[#3D302C]/15 text-[#252321]"
                    }`}
                  />
                </div>
              </div>

              {/* Consultation Quiz Attachment */}
              <div
                className={`p-5 rounded-2xl border space-y-2 ${
                  isMenMode
                    ? "bg-[#252321]/70 border-[#C6A77B]/25"
                    : "bg-[#F3EDE4] border-[#3D302C]/12"
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <UserCheck className="w-4 h-4 text-[#C6A77B]" />
                    <span className="text-sm font-medium">
                      {t.portalPage.consultationProfileTitle}
                    </span>
                  </div>
                  {savedQuiz ? (
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={attachQuiz}
                        onChange={(e) => setAttachQuiz(e.target.checked)}
                        className="accent-[#C6A77B]"
                      />
                      {t.bookingPage.attachQuizLabel}
                    </label>
                  ) : (
                    <Link to="/consultation" className="text-xs text-[#C6A77B] underline">
                      {t.home.takeConsultationQuiz}
                    </Link>
                  )}
                </div>
                {savedQuiz && (
                  <p className="text-xs opacity-75">
                    {t.quizPage.hairLabel}: {savedQuiz.hair_type ? translateQuizOption(savedQuiz.hair_type, lang) : "—"} · {t.quizPage.skinLabel}: {savedQuiz.skin_type ? translateQuizOption(savedQuiz.skin_type, lang) : "—"} · {t.quizPage.desiredLookLabel}:{" "}
                    {savedQuiz.desired_look ? translateQuizOption(savedQuiz.desired_look, lang) : "—"}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] opacity-75 mb-1.5">
                  {t.bookingPage.consultationNotesLabel}
                </label>
                <textarea
                  rows={3}
                  value={consultationNotes}
                  onChange={(e) => setConsultationNotes(e.target.value)}
                  placeholder={t.bookingPage.consultationNotesPlaceholder}
                  className={`w-full rounded-xl border px-4 py-3 text-sm focus:outline-none focus:border-[#C6A77B] ${
                    isMenMode
                      ? "bg-[#252321] border-[#F3EDE4]/20 text-[#F3EDE4]"
                      : "bg-white border-[#3D302C]/15 text-[#252321]"
                  }`}
                />
              </div>

              <div className="space-y-2.5 text-sm opacity-85">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reminderConsent}
                    onChange={(e) => setReminderConsent(e.target.checked)}
                    className="mt-1 accent-[#C6A77B]"
                  />
                  <span>{t.bookingPage.reminderConsentLabel}</span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                    className="mt-1 accent-[#C6A77B]"
                  />
                  <span>{t.bookingPage.marketingConsentLabel}</span>
                </label>
              </div>

              <div className="flex justify-between pt-4 border-t border-current/10">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> {t.bookingPage.back}
                </button>
                <button
                  type="button"
                  disabled={!customerName.trim() || customerPhone.trim().length < 6 || !customerEmail.includes("@")}
                  onClick={() => setStep(6)}
                  className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer ${
                    isMenMode
                      ? "bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321]"
                      : "bg-[#252321] hover:bg-[#C6A77B] text-[#F3EDE4] hover:text-[#252321]"
                  }`}
                >
                  {t.bookingPage.reviewTitle} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 6: Booking Summary + Payment Option + Confirm */}
          {step === 6 && selectedSlot && (
            <div className="space-y-6">
              <div>
                <h2 className="font-editorial text-2xl">6. {t.bookingPage.reviewTitle}</h2>
                <p className={`text-sm ${isMenMode ? "text-[#F3EDE4]/70" : "text-[#3D302C]/75"}`}>
                  {isKn
                    ? "ಅಂತಿಮ ದರ ಮತ್ತು ಅವಧಿಯನ್ನು ನಮ್ಮ ಬುಕಿಂಗ್ ಸರ್ವರ್‌ನಿಂದ ನೇರವಾಗಿ ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ."
                    : "Final pricing and duration are verified directly by our reservation server."}
                </p>
              </div>

              <div
                className={`border rounded-2xl p-6 space-y-4 ${
                  isMenMode
                    ? "bg-[#252321] border-[#C6A77B]/35"
                    : "bg-white border-[#3D302C]/15"
                }`}
              >
                <div className="pb-4 border-b border-current/10 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#C6A77B] font-semibold">
                      {isMenMode ? t.servicesPage.expMen : t.servicesPage.expWomen}
                    </p>
                    <p className="font-editorial text-2xl mt-0.5">
                      {selectedServices.map((s) => translateServiceName(s.name, lang)).join(" + ")}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[11px] uppercase tracking-wider bg-[#C6A77B]/20 text-[#C6A77B] font-semibold">
                    {isMenMode ? t.home.menEyebrow : t.home.womenEyebrow}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pb-4 border-b border-current/10">
                  <div className="flex items-center justify-between sm:block">
                    <span className="text-xs uppercase tracking-wider opacity-65 block">{isKn ? "ಆಯ್ದ ಸ್ಟೈಲಿಸ್ಟ್" : "Selected Stylist"}</span>
                    <span className="font-medium">{translateStaffMember(selectedSlot.staff_name, "", "", lang).name}</span>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <span className="text-xs uppercase tracking-wider opacity-65 block">{isKn ? "ದಿನಾಂಕ" : "Appointment Date"}</span>
                    <span className="font-medium">{selectedDate}</span>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <span className="text-xs uppercase tracking-wider opacity-65 block">{isKn ? "ಸಮಯ" : "Appointment Time"}</span>
                    <span className="font-medium">{selectedSlot.label}</span>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <span className="text-xs uppercase tracking-wider opacity-65 block">{t.bookingPage.totalDuration}</span>
                    <span className="font-medium">{totalDuration} {t.home.minSuffix}</span>
                  </div>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="opacity-75">{isKn ? "ಅತಿಥಿ" : "Guest"}</span>
                    <span className="font-medium">
                      {customerName} · {customerPhone}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="opacity-75">{isKn ? "ಸೇವಾ ದರ" : "Service Price"}</span>
                    <span className="font-medium">{formatCurrency(totalPrice)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="opacity-75">{isKn ? "ತೆರಿಗೆಗಳು" : "Taxes"}</span>
                    <span className="font-medium">{isKn ? "ಒಳಗೊಂಡಿದೆ (GST ಸಹಿತ)" : "Included (GST Inclusive)"}</span>
                  </div>
                  {giftCardInfo?.valid && (
                    <div className="flex items-center justify-between text-[#C6A77B]">
                      <span>{isKn ? "ಗಿಫ್ಟ್ ಕಾರ್ಡ್ ಕ್ರೆಡಿಟ್" : "Gift Card Credit"} ({giftCardCode.toUpperCase()})</span>
                      <span>- {formatCurrency(Math.min(totalPrice, giftCardInfo.balance))}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-3 border-t border-current/15">
                    <span className="font-semibold">{t.bookingPage.totalAmount}</span>
                    <span className="font-editorial text-3xl text-[#C6A77B]">
                      {formatCurrency(estimatedAfterGift)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Gift Card & Payment Option */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-current/15 space-y-2.5">
                  <label className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] opacity-80 font-semibold">
                    <Gift className="w-4 h-4 text-[#C6A77B]" />
                    {t.bookingPage.giftCardLabel}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={giftCardCode}
                      onChange={(e) => setGiftCardCode(e.target.value)}
                      placeholder={t.bookingPage.giftCardPlaceholder}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm uppercase focus:outline-none focus:border-[#C6A77B] ${
                        isMenMode
                          ? "bg-[#252321] border-[#F3EDE4]/20 text-[#F3EDE4]"
                          : "bg-white border-[#3D302C]/15 text-[#252321]"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleCheckGiftCard}
                      className="px-4 py-2 rounded-xl bg-[#C6A77B] text-[#252321] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      {t.bookingPage.apply}
                    </button>
                  </div>
                  {giftCardInfo && (
                    <p className={`text-xs ${giftCardInfo.valid ? "text-emerald-400" : "text-red-400"}`}>
                      {giftCardInfo.message}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-2xl border border-current/15 flex flex-col justify-between space-y-3">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] opacity-80 font-semibold">
                    <ShieldCheck className="w-4 h-4 text-[#C6A77B]" />
                    {isKn ? "ಪಾವತಿ ಆಯ್ಕೆ ಆರಿಸಿ" : "Choose Payment Option"}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPayNow(false)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        !payNow
                          ? "bg-[#C6A77B] text-[#252321] border-[#C6A77B]"
                          : "border-current/20 opacity-80 hover:opacity-100"
                      }`}
                    >
                      {isKn ? "ಸಲೂನ್‌ನಲ್ಲಿ ಪಾವತಿಸಿ" : "Pay at Salon"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayNow(true)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        payNow
                          ? "bg-[#C6A77B] text-[#252321] border-[#C6A77B]"
                          : "border-current/20 opacity-80 hover:opacity-100"
                      }`}
                    >
                      {isKn ? "ಈಗ ಆನ್‌ಲೈನ್ ಪಾವತಿಸಿ" : "Pay Online Now"}
                    </button>
                  </div>
                </div>
              </div>

              {policy && (
                <div className="p-4 rounded-2xl border border-current/15 text-xs opacity-80 leading-relaxed">
                  <strong className="uppercase tracking-wider text-[#C6A77B]">
                    {isKn ? "ರದ್ದತಿ ನೀತಿ: " : "Cancellation Policy: "}
                  </strong>
                  {isKn
                    ? "ನಿಮ್ಮ ನಿಗದಿತ ಭೇಟಿಗಿಂತ 12 ಗಂಟೆಗಳ ಮೊದಲು ಯಾವುದೇ ಶುಲ್ಕವಿಲ್ಲದೆ ಮರುನಿಗದಿ ಅಥವಾ ರದ್ದು ಮಾಡಬಹುದು. 12 ಗಂಟೆಗಳ ಒಳಗಿನ ರದ್ದತಿಗೆ 25% ಶುಲ್ಕ ಅನ್ವಯವಾಗುತ್ತದೆ."
                    : policy.policy_text}
                </div>
              )}

              <div className="flex justify-between pt-4 border-t border-current/10">
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> {t.bookingPage.back}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmBooking}
                  className="inline-flex items-center gap-2 bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321] text-xs font-semibold uppercase tracking-[0.14em] px-9 py-4 rounded-full transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? t.bookingPage.confirming : t.bookingPage.confirmBooking}
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 7: Confirmation Screen */}
          {step === 7 && confirmedBooking && (
            <div className="text-center space-y-7 py-4">
              <div className="w-16 h-16 rounded-full border border-[#C6A77B] text-[#C6A77B] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <p className="text-xs uppercase tracking-[0.22em] text-[#C6A77B] font-semibold">
                  {confirmedBooking.status === "pending"
                    ? isKn
                      ? "ವಿನಂತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ · ಸ್ಟುಡಿಯೋ ಅನುಮೋದನೆ ಬಾಕಿ ಇದೆ"
                      : "Request Received · Pending Studio Approval"
                    : t.bookingPage.confirmedTitle}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl">
                  {isKn
                    ? `ನಿಮ್ಮನ್ನು ಸ್ವಾಗತಿಸಲು ನಾವು ಎದುರು ನೋಡುತ್ತಿದ್ದೇವೆ, ${confirmedBooking.customer_name.split(" ")[0]}.`
                    : `We look forward to welcoming you, ${confirmedBooking.customer_name.split(" ")[0]}.`}
                </h2>
                <p className="text-sm opacity-80">
                  {t.bookingPage.bookingRefLabel}:{" "}
                  <span className="font-mono font-semibold bg-[#C6A77B]/20 text-[#C6A77B] px-3 py-1 rounded-lg border border-[#C6A77B]/40">
                    {confirmedBooking.booking_ref}
                  </span>
                </p>
              </div>

              <div
                className={`max-w-lg mx-auto border rounded-2xl p-6 text-left space-y-3 text-sm ${
                  isMenMode
                    ? "bg-[#252321] border-[#C6A77B]/30"
                    : "bg-white border-[#3D302C]/15"
                }`}
              >
                <div className="flex justify-between">
                  <span className="opacity-70">{t.nav.services}</span>
                  <span className="font-medium text-right">
                    {confirmedBooking.service_names.map((n) => translateServiceName(n, lang)).join(" + ")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">{isKn ? "ಸ್ಟೈಲಿಸ್ಟ್" : "Stylist"}</span>
                  <span className="font-medium">{translateStaffMember(confirmedBooking.staff_name, "", "", lang).name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">{isKn ? "ದಿನಾಂಕ ಮತ್ತು ಸಮಯ" : "Date & Time"}</span>
                  <span className="font-medium">
                    {new Date(confirmedBooking.start_at).toLocaleString(isKn ? "kn-IN" : "en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">{t.bookingPage.totalAmount}</span>
                  <span className="font-medium">
                    {formatCurrency(confirmedBooking.total_price)} (
                    {confirmedBooking.payment?.status === "paid"
                      ? isKn
                        ? "ಪಾವತಿಸಲಾಗಿದೆ"
                        : "Paid"
                      : isKn
                      ? "ಸಲೂನ್‌ನಲ್ಲಿ ಪಾವತಿ"
                      : "Pay at Salon"}
                    )
                  </span>
                </div>
                <div className="pt-2 border-t border-current/10 text-xs text-[#C6A77B] flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4" />
                  <span>
                    {isKn
                      ? `ಇಮೇಲ್${confirmedBooking.reminder_consent ? " ಮತ್ತು ವಾಟ್ಸಾಪ್ (24 ಗಂಟೆ ಜ್ಞಾಪನೆ)" : ""} ಮೂಲಕ ದೃಢೀಕರಣ ಕಳುಹಿಸಲಾಗಿದೆ.`
                      : `Confirmation dispatched via Email${confirmedBooking.reminder_consent ? " & WhatsApp (24h reminder scheduled)" : ""}.`}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <a
                  href={`/api/bookings/${confirmedBooking.id}/ics`}
                  download={`${confirmedBooking.booking_ref}.ics`}
                  className="inline-flex items-center gap-2 bg-[#C6A77B] hover:bg-[#F3EDE4] text-[#252321] text-xs font-semibold uppercase tracking-[0.14em] px-7 py-3.5 rounded-full transition-colors"
                >
                  <Download className="w-4 h-4" /> {t.bookingPage.addToCalendar}
                </a>
                <Link
                  to="/portal"
                  className="inline-flex items-center gap-2 border border-current/25 hover:border-[#C6A77B] text-xs font-medium uppercase tracking-[0.14em] px-7 py-3.5 rounded-full transition-colors"
                >
                  {t.bookingPage.viewPortal}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
