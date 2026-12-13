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
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { formatCurrency } from "../config/theme";
import { useAuth } from "../context/AuthContext";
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

export function BookingPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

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

        const qService = Number(searchParams.get("service"));
        if (qService && svcs.some((s) => s.id === qService)) {
          setSelectedServiceIds([qService]);
        }
        const qStylist = Number(searchParams.get("stylist"));
        if (qStylist && stf.some((s) => s.id === qStylist)) {
          setSelectedStaffId(qStylist);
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
    if (selectedServiceIds.length === 0) return staff;
    return staff.filter((member) =>
      selectedServiceIds.every((sid) => member.service_ids.includes(sid))
    );
  }, [staff, selectedServiceIds]);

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

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 lg:py-16 animate-editorial-enter">
      {/* Header */}
      <div className="text-center space-y-2 mb-10">
        <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
          Atelier Reservation Engine
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#1C1917]">
          Reserve Your Experience
        </h1>
      </div>

      {/* 7-Step Stepper */}
      <div className="mb-10 overflow-x-auto pb-2">
        <div className="flex items-center justify-between min-w-[640px] gap-2">
          {STEPS.map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num;
            return (
              <div key={label} className="flex items-center flex-1 last:flex-none">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                      done
                        ? "bg-[#9A7B56] text-white"
                        : active
                          ? "bg-[#1C1917] text-[#FAF8F5]"
                          : "bg-[#E6DFD5] text-[#57534E]"
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" /> : num}
                  </div>
                  <span
                    className={`text-xs uppercase tracking-[0.1em] whitespace-nowrap ${
                      active ? "font-semibold text-[#1C1917]" : "text-[#57534E]"
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`h-px flex-1 mx-3 ${done ? "bg-[#9A7B56]" : "bg-[#E6DFD5]"}`} />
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

      <div className="bg-white border border-[#E6DFD5] rounded-3xl p-6 sm:p-10 shadow-sm">
        {/* STEP 1: Select Service(s) */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-editorial text-2xl text-[#1C1917]">1. Select Treatment(s)</h2>
                <p className="text-sm text-[#57534E]">Choose one or combine multiple rituals in a single visit.</p>
              </div>
              {selectedServices.length > 0 && (
                <div className="text-sm font-medium bg-[#F3EFE8] px-4 py-2 rounded-full border border-[#E6DFD5]">
                  {selectedServices.length} selected · {totalDuration} min · {formatCurrency(totalPrice)}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map((svc) => {
                const isSelected = selectedServiceIds.includes(svc.id);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => toggleService(svc.id)}
                    className={`text-left p-5 rounded-2xl border transition-all flex items-start gap-4 cursor-pointer ${
                      isSelected
                        ? "border-[#9A7B56] bg-[#F3EFE8] ring-1 ring-[#9A7B56]"
                        : "border-[#E6DFD5] hover:border-[#9A7B56]/60"
                    }`}
                  >
                    <img
                      src={svc.image_url || "/images/service-hair.jpg"}
                      alt={svc.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#9A7B56] font-medium">
                          {svc.category}
                        </span>
                        <span className="text-sm font-medium text-[#1C1917]">
                          {formatCurrency(svc.price)}
                        </span>
                      </div>
                      <p className="font-editorial text-lg text-[#1C1917] mt-0.5">{svc.name}</p>
                      <p className="text-xs text-[#57534E] flex items-center gap-1 mt-1">
                        <Clock className="w-3 h-3 text-[#9A7B56]" />
                        {svc.duration_minutes} min
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-4 border-t border-[#E6DFD5]">
              <button
                type="button"
                disabled={selectedServiceIds.length === 0}
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer"
              >
                Choose Stylist <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Choose Stylist */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-editorial text-2xl text-[#1C1917]">2. Choose Your Specialist</h2>
              <p className="text-sm text-[#57534E]">
                Showing artists certified for all selected services ({eligibleStaff.length} available).
              </p>
            </div>

            {eligibleStaff.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#F3EFE8] border border-[#E6DFD5] text-sm text-[#57534E]">
                No single specialist performs that exact combination together. Please go back and book them as separate sessions.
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
                      ? "border-[#9A7B56] bg-[#F3EFE8] ring-1 ring-[#9A7B56]"
                      : "border-[#E6DFD5] hover:border-[#9A7B56]/60"
                  }`}
                >
                  <div className="w-14 h-14 rounded-full bg-[#1C1917] text-[#FAF8F5] flex items-center justify-center shrink-0">
                    <Sparkles className="w-6 h-6 text-[#9A7B56]" />
                  </div>
                  <div>
                    <p className="font-editorial text-lg text-[#1C1917]">Any Available Expert</p>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      Maximum slot flexibility · Paired automatically with an open specialist
                    </p>
                  </div>
                </button>

                {eligibleStaff.map((member) => (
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
                        ? "border-[#9A7B56] bg-[#F3EFE8] ring-1 ring-[#9A7B56]"
                        : "border-[#E6DFD5] hover:border-[#9A7B56]/60"
                    }`}
                  >
                    <img
                      src={member.avatar_url || "/images/stylist-1.jpg"}
                      alt={member.name}
                      className="w-14 h-14 rounded-full object-cover object-top border border-[#E6DFD5] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-editorial text-lg text-[#1C1917]">{member.name}</p>
                      <p className="text-xs text-[#9A7B56] truncate">{member.specialty}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-[#E6DFD5]">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                disabled={eligibleStaff.length === 0}
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer"
              >
                Choose Date <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Choose Date (grey out closed salon days / zero-slot dates) */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-2xl text-[#1C1917]">3. Choose Date</h2>
                <p className="text-sm text-[#57534E]">
                  Closed days (Sundays) and fully booked dates are shaded out automatically.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="p-2 rounded-full border border-[#E6DFD5] hover:border-[#9A7B56] cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-editorial text-lg min-w-[150px] text-center">{monthTitle}</span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="p-2 rounded-full border border-[#E6DFD5] hover:border-[#9A7B56] cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {calendarLoading ? (
              <div className="h-64 rounded-2xl bg-[#F3EFE8] animate-pulse" />
            ) : (
              <div>
                <div className="grid grid-cols-7 gap-2 text-center text-[11px] uppercase tracking-[0.14em] text-[#57534E] mb-2">
                  {WEEKDAYS.map((wd) => (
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
                            ? "bg-[#F3EFE8]/60 border-transparent text-[#57534E]/35 cursor-not-allowed line-through"
                            : isSelected
                              ? "bg-[#1C1917] text-[#FAF8F5] border-[#1C1917] cursor-pointer"
                              : "bg-white border-[#E6DFD5] hover:border-[#9A7B56] text-[#1C1917] cursor-pointer"
                        }`}
                      >
                        <div className="text-sm font-medium">{dayNum}</div>
                        <div className={`text-[10px] mt-0.5 ${isSelected ? "text-[#E6DFD5]" : "text-[#9A7B56]"}`}>
                          {day.has_slots ? `${day.slot_count} slots` : "Closed"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-[#E6DFD5]">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                disabled={!selectedDate}
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer"
              >
                Select Time <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Choose Time Slot */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-editorial text-2xl text-[#1C1917]">4. Select Time Slot</h2>
              <p className="text-sm text-[#57534E]">
                Real-time availability for {selectedDate} ({totalDuration} min session).
              </p>
            </div>

            {slotsLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-[#F3EFE8] animate-pulse" />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-[#F3EFE8] border border-[#E6DFD5]">
                <p className="font-editorial text-xl text-[#1C1917]">No open slots on this date</p>
                <p className="text-sm text-[#57534E] mt-1">Please choose another day.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {slots.map((slot) => {
                  const active = selectedSlot?.start_at === slot.start_at;
                  return (
                    <button
                      key={slot.start_at}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? "bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]"
                          : "bg-white border-[#E6DFD5] hover:border-[#9A7B56]"
                      }`}
                    >
                      <p className="text-sm font-medium">{slot.label}</p>
                      <p className={`text-[11px] mt-0.5 truncate ${active ? "text-[#E6DFD5]" : "text-[#57534E]"}`}>
                        with {slot.staff_name.split(" ")[0]}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-[#E6DFD5]">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                disabled={!selectedSlot}
                onClick={() => setStep(5)}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer"
              >
                Your Details <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Customer Details + Beauty Quiz + Reminder Consent */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-editorial text-2xl text-[#1C1917]">5. Guest Details & Preferences</h2>
              <p className="text-sm text-[#57534E]">
                Confirm where we should send your calendar invite and arrival notes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#57534E] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Riya Sen"
                  className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm focus:outline-none focus:border-[#9A7B56]"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#57534E] mb-1.5">
                  Mobile / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98201 44120"
                  className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm focus:outline-none focus:border-[#9A7B56]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-[0.12em] text-[#57534E] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="riya@client.in"
                  className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm focus:outline-none focus:border-[#9A7B56]"
                />
              </div>
            </div>

            {/* Beauty Quiz Attachment */}
            <div className="p-5 rounded-2xl bg-[#F3EFE8] border border-[#E6DFD5] space-y-2">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-4 h-4 text-[#9A7B56]" />
                  <span className="text-sm font-medium text-[#1C1917]">
                    Beauty Consultation Quiz Profile
                  </span>
                </div>
                {savedQuiz ? (
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={attachQuiz}
                      onChange={(e) => setAttachQuiz(e.target.checked)}
                      className="accent-[#9A7B56]"
                    />
                    Attach to booking
                  </label>
                ) : (
                  <Link to="/consultation" className="text-xs text-[#9A7B56] underline">
                    Take Quiz Now
                  </Link>
                )}
              </div>
              {savedQuiz && (
                <p className="text-xs text-[#57534E]">
                  Hair: {savedQuiz.hair_type || "—"} · Skin: {savedQuiz.skin_type || "—"} · Look:{" "}
                  {savedQuiz.desired_look || "—"}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#57534E] mb-1.5">
                Additional Consultation Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={consultationNotes}
                onChange={(e) => setConsultationNotes(e.target.value)}
                placeholder="Any preferences, event timings, or beverage notes..."
                className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm focus:outline-none focus:border-[#9A7B56]"
              />
            </div>

            <div className="space-y-2.5 text-sm text-[#57534E]">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminderConsent}
                  onChange={(e) => setReminderConsent(e.target.checked)}
                  className="mt-1 accent-[#9A7B56]"
                />
                <span>
                  I consent to receive appointment confirmations & 24-hour reminders via WhatsApp and Email.
                </span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="mt-1 accent-[#9A7B56]"
                />
                <span>
                  Receive private seasonal atelier invitations and loyalty privileges.
                </span>
              </label>
            </div>

            <div className="flex justify-between pt-4 border-t border-[#E6DFD5]">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                disabled={!customerName.trim() || customerPhone.trim().length < 6 || !customerEmail.includes("@")}
                onClick={() => setStep(6)}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-40 cursor-pointer"
              >
                Review Reservation <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: Review & Confirm */}
        {step === 6 && selectedSlot && (
          <div className="space-y-6">
            <div>
              <h2 className="font-editorial text-2xl text-[#1C1917]">6. Review & Confirm</h2>
              <p className="text-sm text-[#57534E]">
                Final pricing and duration are verified directly by our reservation server.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-[#E6DFD5] rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap justify-between gap-4 pb-4 border-b border-[#E6DFD5]">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7B56]">Treatments</p>
                  <p className="font-editorial text-xl text-[#1C1917]">
                    {selectedServices.map((s) => s.name).join(" + ")}
                  </p>
                  <p className="text-xs text-[#57534E] mt-1">
                    {totalDuration} minutes · Specialist: {selectedSlot.staff_name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7B56]">When</p>
                  <p className="font-medium text-sm text-[#1C1917]">{selectedDate}</p>
                  <p className="text-sm text-[#57534E]">{selectedSlot.label}</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-[#57534E]">Guest</span>
                <span className="font-medium text-[#1C1917]">
                  {customerName} · {customerPhone}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#57534E]">Treatment Total</span>
                <span className="font-medium text-[#1C1917]">{formatCurrency(totalPrice)}</span>
              </div>
              {giftCardInfo?.valid && (
                <div className="flex items-center justify-between text-sm text-[#9A7B56]">
                  <span>Gift Card Credit ({giftCardCode.toUpperCase()})</span>
                  <span>- {formatCurrency(Math.min(totalPrice, giftCardInfo.balance))}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-3 border-t border-[#E6DFD5]">
                <span className="font-medium text-[#1C1917]">Payable Amount</span>
                <span className="font-editorial text-2xl text-[#1C1917]">
                  {formatCurrency(estimatedAfterGift)}
                </span>
              </div>
            </div>

            {/* Gift Card & Optional Pre-Pay */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl border border-[#E6DFD5] space-y-2.5">
                <label className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#57534E] font-medium">
                  <Gift className="w-4 h-4 text-[#9A7B56]" />
                  Apply Gift Card Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={giftCardCode}
                    onChange={(e) => setGiftCardCode(e.target.value)}
                    placeholder="GFT-LUXE-2026"
                    className="flex-1 rounded-xl border border-[#E6DFD5] px-3 py-2 text-sm uppercase focus:outline-none focus:border-[#9A7B56]"
                  />
                  <button
                    type="button"
                    onClick={handleCheckGiftCard}
                    className="px-4 py-2 rounded-xl bg-[#F3EFE8] hover:bg-[#E6DFD5] text-xs font-medium uppercase tracking-wider cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {giftCardInfo && (
                  <p className={`text-xs ${giftCardInfo.valid ? "text-emerald-700" : "text-red-600"}`}>
                    {giftCardInfo.message}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl border border-[#E6DFD5] flex flex-col justify-between space-y-2">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#57534E] font-medium">
                  <ShieldCheck className="w-4 h-4 text-[#9A7B56]" />
                  Settlement Preference
                </div>
                <label className="flex items-start gap-2.5 text-sm text-[#1C1917] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payNow}
                    onChange={(e) => setPayNow(e.target.checked)}
                    className="mt-1 accent-[#9A7B56]"
                  />
                  <span>
                    Complete instant verified payment now (otherwise pay seamlessly at the atelier).
                  </span>
                </label>
              </div>
            </div>

            {policy && (
              <div className="p-4 rounded-2xl bg-[#F3EFE8] border border-[#E6DFD5] text-xs text-[#57534E] leading-relaxed">
                <strong className="text-[#1C1917] uppercase tracking-wider">Cancellation Policy: </strong>
                {policy.policy_text}
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-[#E6DFD5]">
              <button
                type="button"
                onClick={() => setStep(5)}
                className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmBooking}
                className="inline-flex items-center gap-2 bg-[#9A7B56] hover:bg-[#7E6242] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-9 py-4 rounded-full transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Locking Time Slot..." : "Confirm Appointment"}
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 7: Confirmation Screen */}
        {step === 7 && confirmedBooking && (
          <div className="text-center space-y-7 py-4">
            <div className="w-16 h-16 rounded-full bg-[#F3EFE8] border border-[#9A7B56] text-[#9A7B56] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
                {confirmedBooking.status === "pending"
                  ? "Request Received · Pending Studio Approval"
                  : "Appointment Confirmed"}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#1C1917]">
                We look forward to welcoming you, {confirmedBooking.customer_name.split(" ")[0]}.
              </h2>
              <p className="text-sm text-[#57534E]">
                Booking Reference:{" "}
                <span className="font-mono font-semibold text-[#1C1917] bg-[#F3EFE8] px-3 py-1 rounded-lg border border-[#E6DFD5]">
                  {confirmedBooking.booking_ref}
                </span>
              </p>
            </div>

            <div className="max-w-lg mx-auto bg-[#FAF8F5] border border-[#E6DFD5] rounded-2xl p-6 text-left space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#57534E]">Service(s)</span>
                <span className="font-medium text-[#1C1917] text-right">
                  {confirmedBooking.service_names.join(" + ")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">Stylist</span>
                <span className="font-medium text-[#1C1917]">{confirmedBooking.staff_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">Date & Time</span>
                <span className="font-medium text-[#1C1917]">
                  {new Date(confirmedBooking.start_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">Verified Total</span>
                <span className="font-medium text-[#1C1917]">
                  {formatCurrency(confirmedBooking.total_price)} (
                  {confirmedBooking.payment?.status === "paid" ? "Paid" : "Pay at Salon"})
                </span>
              </div>
              <div className="pt-2 border-t border-[#E6DFD5] text-xs text-[#9A7B56] flex items-center gap-2">
                <CalendarIcon className="w-4 h-4" />
                <span>
                  Confirmation dispatched via Email
                  {confirmedBooking.reminder_consent ? " & WhatsApp (24h reminder scheduled)" : ""}.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <a
                href={`/api/bookings/${confirmedBooking.id}/ics`}
                download={`${confirmedBooking.booking_ref}.ics`}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-7 py-3.5 rounded-full transition-colors"
              >
                <Download className="w-4 h-4" /> Add to Calendar (.ics)
              </a>
              <Link
                to="/portal"
                className="inline-flex items-center gap-2 border border-[#1C1917]/30 hover:border-[#9A7B56] text-xs font-medium uppercase tracking-[0.14em] px-7 py-3.5 rounded-full transition-colors"
              >
                Manage in Client Portal
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
