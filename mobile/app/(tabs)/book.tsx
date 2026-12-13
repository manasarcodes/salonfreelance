import { useEffect, useMemo, useState } from "react";
import { Image, Linking, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react-native";
import { SALON_THEME, formatCurrency } from "@salon/theme";
import { bookingCustomerSchema } from "@salon/shared";
import type {
  AvailableSlot,
  Booking,
  CancellationPolicy,
  ConsultationQuizPayload,
  DayAvailabilitySummary,
  Service,
  StaffMember,
} from "@salon/shared";
import { QUIZ_KEY, mobileApi } from "../../src/lib/api";
import { resolveSalonImage } from "../../src/lib/images";
import { getStorageItem } from "../../src/lib/storage";
import { useAuth } from "../../src/context/AuthContext";

const STEP_LABELS = ["Services", "Stylist", "Date", "Slot", "Details", "Review", "Done"];

export default function MobileBookingScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ service?: string; stylist?: string }>();

  const [step, setStep] = useState(1);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [policy, setPolicy] = useState<CancellationPolicy | null>(null);

  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth() + 1);
  const [calDays, setCalDays] = useState<DayAvailabilitySummary[]>([]);

  const [selectedDate, setSelectedDate] = useState("");
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [savedQuiz, setSavedQuiz] = useState<ConsultationQuizPayload | null>(null);
  const [attachQuiz, setAttachQuiz] = useState(true);
  const [reminderConsent, setReminderConsent] = useState(true);

  const [giftCode, setGiftCode] = useState("");
  const [giftInfo, setGiftInfo] = useState<{ valid: boolean; balance: number; msg: string } | null>(
    null
  );
  const [payNow, setPayNow] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  useEffect(() => {
    Promise.all([
      mobileApi.getServices(),
      mobileApi.getStaff(),
      mobileApi.getCancellationPolicy(),
    ])
      .then(([svcs, stf, pol]) => {
        setServices(svcs);
        setStaff(stf);
        setPolicy(pol);
        if (params.service && svcs.some((s) => s.id === Number(params.service))) {
          setSelectedServiceIds([Number(params.service)]);
        }
        if (params.stylist && stf.some((m) => m.id === Number(params.stylist))) {
          setSelectedStaffId(Number(params.stylist));
        }
      })
      .catch(() => {});

    getStorageItem(QUIZ_KEY).then((raw) => {
      if (raw) {
        try {
          setSavedQuiz(JSON.parse(raw));
        } catch {
          // ignore
        }
      }
    });
  }, [params.service, params.stylist]);

  useEffect(() => {
    if (user) {
      setCustomerName((p) => p || user.name);
      setCustomerEmail((p) => p || user.email);
    }
  }, [user]);

  useEffect(() => {
    if (step !== 3 || selectedServiceIds.length === 0) return;
    mobileApi
      .getCalendarAvailability(calYear, calMonth, selectedServiceIds, selectedStaffId)
      .then(setCalDays)
      .catch(() => setCalDays([]));
  }, [step, calYear, calMonth, selectedServiceIds, selectedStaffId]);

  useEffect(() => {
    if (!selectedDate || selectedServiceIds.length === 0) return;
    setSelectedSlot(null);
    mobileApi
      .getAvailableSlots(selectedDate, selectedServiceIds, selectedStaffId)
      .then(setSlots)
      .catch(() => setSlots([]));
  }, [selectedDate, selectedServiceIds, selectedStaffId]);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const totalPrice = useMemo(
    () => selectedServices.reduce((a, b) => a + Number(b.price), 0),
    [selectedServices]
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((a, b) => a + b.duration_minutes, 0),
    [selectedServices]
  );

  const eligibleStaff = useMemo(() => {
    if (selectedServiceIds.length === 0) return staff;
    return staff.filter((m) => selectedServiceIds.every((id) => m.service_ids.includes(id)));
  }, [staff, selectedServiceIds]);

  const toggleService = (id: number) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setSelectedDate("");
    setSelectedSlot(null);
  };

  const handleValidateDetailsAndContinue = () => {
    setError("");
    const parsed = bookingCustomerSchema.safeParse({
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: customerEmail,
      consultation_notes: notes,
      reminder_consent: reminderConsent,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please fill in valid contact details");
      return;
    }
    setStep(6);
  };

  const handleCheckGift = async () => {
    if (!giftCode.trim()) return;
    try {
      const gc = await mobileApi.checkGiftCardBalance(giftCode.trim());
      if (!gc.active || Number(gc.remaining_balance) <= 0) {
        setGiftInfo({ valid: false, balance: 0, msg: "Gift card inactive or empty." });
      } else {
        setGiftInfo({
          valid: true,
          balance: Number(gc.remaining_balance),
          msg: `Applied up to ${formatCurrency(gc.remaining_balance)}`,
        });
      }
    } catch {
      setGiftInfo({ valid: false, balance: 0, msg: "Gift card code not found." });
    }
  };

  const handleConfirm = async () => {
    if (!selectedSlot) return;
    setSubmitting(true);
    setError("");
    try {
      const booking = await mobileApi.createBooking({
        service_ids: selectedServiceIds,
        staff_id: selectedStaffId,
        start_at: selectedSlot.start_at,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_email: customerEmail.trim(),
        consultation_notes: notes.trim(),
        consultation_quiz: attachQuiz && savedQuiz ? savedQuiz : null,
        reminder_consent: reminderConsent,
        marketing_consent: false,
        gift_card_code: giftInfo?.valid ? giftCode.trim().toUpperCase() : null,
        pay_now: payNow,
      });
      if (payNow && booking.payment && booking.payment.status === "pending") {
        booking.payment = await mobileApi.verifyPayment(
          booking.id,
          booking.payment.provider_reference
        );
      }
      setConfirmed(booking);
      setStep(7);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(calYear, calMonth - 1 + delta, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth() + 1);
  };

  return (
    <SafeAreaView className="flex-1 bg-alabaster" edges={["top"]}>
      <ScrollView className="flex-1 px-6 py-5" showsVerticalScrollIndicator={false}>
        <Text className="text-bronze text-[10px] uppercase tracking-[2px] font-medium">
          7-Step Reservation
        </Text>
        <Text
          style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
          className="text-3xl text-espresso mt-1 mb-4"
        >
          Book Appointment
        </Text>

        {/* Compact Stepper */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
        >
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num;
            return (
              <View
                key={label}
                className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full ${
                  done ? "bg-bronze" : active ? "bg-espresso" : "bg-surface border border-taupe"
                }`}
              >
                {done ? (
                  <Check size={11} color="#FAF8F5" />
                ) : (
                  <Text className={`text-[10px] font-bold ${active ? "text-alabaster" : "text-muted"}`}>
                    {num}
                  </Text>
                )}
                <Text
                  className={`text-[10px] uppercase tracking-wider ${
                    done || active ? "text-alabaster" : "text-muted"
                  }`}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </ScrollView>

        {error ? (
          <View className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200">
            <Text className="text-xs text-red-700">{error}</Text>
          </View>
        ) : null}

        <View className="bg-white border border-taupe rounded-3xl p-5 space-y-4 mb-10">
          {/* STEP 1 */}
          {step === 1 && (
            <View className="space-y-3">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                1. Select Treatment(s)
              </Text>
              {selectedServices.length > 0 && (
                <Text className="text-xs text-bronze font-medium">
                  {selectedServices.length} selected · {totalDuration} min · {formatCurrency(totalPrice)}
                </Text>
              )}
              {services.map((svc) => {
                const active = selectedServiceIds.includes(svc.id);
                return (
                  <Pressable
                    key={svc.id}
                    onPress={() => toggleService(svc.id)}
                    className={`p-3.5 rounded-2xl border flex-row items-center gap-3 ${
                      active ? "bg-surface border-bronze" : "bg-white border-taupe"
                    }`}
                  >
                    <Image
                      source={resolveSalonImage(svc.image_url)}
                      className="w-14 h-14 rounded-xl"
                      resizeMode="cover"
                    />
                    <View className="flex-1">
                      <Text className="text-[10px] uppercase tracking-widest text-bronze">
                        {svc.category}
                      </Text>
                      <Text
                        style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                        className="text-base text-espresso"
                      >
                        {svc.name}
                      </Text>
                      <Text className="text-xs text-muted">
                        {formatCurrency(svc.price)} · {svc.duration_minutes} min
                      </Text>
                    </View>
                  </Pressable>
                );
              })}

              <Pressable
                disabled={selectedServiceIds.length === 0}
                onPress={() => setStep(2)}
                className={`mt-2 rounded-full py-3.5 items-center ${
                  selectedServiceIds.length === 0 ? "bg-taupe" : "bg-espresso"
                }`}
              >
                <Text className="text-alabaster text-xs uppercase tracking-widest font-medium">
                  Choose Stylist
                </Text>
              </Pressable>
            </View>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <View className="space-y-3">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                2. Choose Stylist
              </Text>

              <Pressable
                onPress={() => {
                  setSelectedStaffId(null);
                  setSelectedDate("");
                }}
                className={`p-4 rounded-2xl border flex-row items-center gap-3 ${
                  selectedStaffId === null ? "bg-surface border-bronze" : "bg-white border-taupe"
                }`}
              >
                <View className="w-12 h-12 rounded-full bg-espresso items-center justify-center">
                  <Sparkles size={18} color={SALON_THEME.palette.bronze} />
                </View>
                <View className="flex-1">
                  <Text
                    style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                    className="text-base text-espresso"
                  >
                    Any Available Expert
                  </Text>
                  <Text className="text-xs text-muted">Maximum slot availability</Text>
                </View>
              </Pressable>

              {eligibleStaff.map((m) => (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    setSelectedStaffId(m.id);
                    setSelectedDate("");
                  }}
                  className={`p-4 rounded-2xl border flex-row items-center gap-3 ${
                    selectedStaffId === m.id ? "bg-surface border-bronze" : "bg-white border-taupe"
                  }`}
                >
                  <Image
                    source={resolveSalonImage(m.avatar_url, "/images/stylist-1.jpg")}
                    className="w-12 h-12 rounded-full"
                    resizeMode="cover"
                  />
                  <View className="flex-1">
                    <Text
                      style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                      className="text-base text-espresso"
                    >
                      {m.name}
                    </Text>
                    <Text className="text-xs text-bronze">{m.specialty}</Text>
                  </View>
                </Pressable>
              ))}

              <View className="flex-row justify-between pt-3 border-t border-taupe">
                <Pressable onPress={() => setStep(1)} className="flex-row items-center gap-1 py-2">
                  <ArrowLeft size={14} color={SALON_THEME.palette.inkMuted} />
                  <Text className="text-xs uppercase tracking-wider text-muted">Back</Text>
                </Pressable>
                <Pressable
                  disabled={eligibleStaff.length === 0}
                  onPress={() => setStep(3)}
                  className="bg-espresso px-6 py-3 rounded-full"
                >
                  <Text className="text-alabaster text-xs uppercase tracking-widest">
                    Choose Date
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <View className="space-y-4">
              <View className="flex-row items-center justify-between">
                <Text
                  style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                  className="text-xl text-espresso"
                >
                  3. Choose Date
                </Text>
                <View className="flex-row items-center gap-2">
                  <Pressable onPress={() => shiftMonth(-1)} className="px-2.5 py-1 border border-taupe rounded-full">
                    <Text className="text-xs">‹</Text>
                  </Pressable>
                  <Text className="text-xs font-medium text-espresso">
                    {new Date(calYear, calMonth - 1, 1).toLocaleDateString("en-IN", {
                      month: "short",
                      year: "numeric",
                    })}
                  </Text>
                  <Pressable onPress={() => shiftMonth(1)} className="px-2.5 py-1 border border-taupe rounded-full">
                    <Text className="text-xs">›</Text>
                  </Pressable>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-2">
                {calDays.map((day) => {
                  const num = day.date.split("-")[2];
                  const active = selectedDate === day.date;
                  return (
                    <Pressable
                      key={day.date}
                      disabled={!day.has_slots}
                      onPress={() => setSelectedDate(day.date)}
                      className={`w-[18%] py-2.5 rounded-xl border items-center ${
                        !day.has_slots
                          ? "bg-surface/60 border-transparent opacity-40"
                          : active
                            ? "bg-espresso border-espresso"
                            : "bg-white border-taupe"
                      }`}
                    >
                      <Text className={`text-xs font-medium ${active ? "text-alabaster" : "text-espresso"}`}>
                        {num}
                      </Text>
                      <Text className={`text-[9px] ${active ? "text-taupe" : "text-bronze"}`}>
                        {day.has_slots ? `${day.slot_count}s` : "Off"}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row justify-between pt-3 border-t border-taupe">
                <Pressable onPress={() => setStep(2)} className="flex-row items-center gap-1 py-2">
                  <ArrowLeft size={14} color={SALON_THEME.palette.inkMuted} />
                  <Text className="text-xs uppercase tracking-wider text-muted">Back</Text>
                </Pressable>
                <Pressable
                  disabled={!selectedDate}
                  onPress={() => setStep(4)}
                  className={`px-6 py-3 rounded-full ${!selectedDate ? "bg-taupe" : "bg-espresso"}`}
                >
                  <Text className="text-alabaster text-xs uppercase tracking-widest">
                    Time Slots
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <View className="space-y-4">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                4. Select Time ({selectedDate})
              </Text>
              <View className="flex-row flex-wrap gap-2.5">
                {slots.map((slot) => {
                  const active = selectedSlot?.start_at === slot.start_at;
                  return (
                    <Pressable
                      key={slot.start_at}
                      onPress={() => setSelectedSlot(slot)}
                      className={`w-[48%] p-3 rounded-2xl border ${
                        active ? "bg-espresso border-espresso" : "bg-white border-taupe"
                      }`}
                    >
                      <Text className={`text-sm font-medium ${active ? "text-alabaster" : "text-espresso"}`}>
                        {slot.label}
                      </Text>
                      <Text className={`text-[11px] ${active ? "text-taupe" : "text-muted"}`}>
                        with {slot.staff_name.split(" ")[0]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row justify-between pt-3 border-t border-taupe">
                <Pressable onPress={() => setStep(3)} className="flex-row items-center gap-1 py-2">
                  <ArrowLeft size={14} color={SALON_THEME.palette.inkMuted} />
                  <Text className="text-xs uppercase tracking-wider text-muted">Back</Text>
                </Pressable>
                <Pressable
                  disabled={!selectedSlot}
                  onPress={() => setStep(5)}
                  className={`px-6 py-3 rounded-full ${!selectedSlot ? "bg-taupe" : "bg-espresso"}`}
                >
                  <Text className="text-alabaster text-xs uppercase tracking-widest">
                    Your Details
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* STEP 5 */}
          {step === 5 && (
            <View className="space-y-3">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                5. Guest Details
              </Text>
              <TextInput
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Full Name *"
                className="bg-alabaster border border-taupe rounded-xl px-4 py-3 text-sm text-espresso"
              />
              <TextInput
                value={customerPhone}
                onChangeText={setCustomerPhone}
                keyboardType="phone-pad"
                placeholder="Mobile / WhatsApp *"
                className="bg-alabaster border border-taupe rounded-xl px-4 py-3 text-sm text-espresso"
              />
              <TextInput
                value={customerEmail}
                onChangeText={setCustomerEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="Email Address *"
                className="bg-alabaster border border-taupe rounded-xl px-4 py-3 text-sm text-espresso"
              />
              <TextInput
                value={notes}
                onChangeText={setNotes}
                multiline
                placeholder="Optional consultation notes..."
                className="bg-alabaster border border-taupe rounded-xl px-4 py-3 text-sm text-espresso min-h-[70px]"
              />

              {savedQuiz && (
                <View className="bg-surface border border-taupe rounded-2xl p-3.5 flex-row items-center justify-between">
                  <Text className="text-xs text-espresso flex-1 pr-2">
                    Attach Beauty Quiz ({savedQuiz.hair_type || "Saved"})
                  </Text>
                  <Switch
                    value={attachQuiz}
                    onValueChange={setAttachQuiz}
                    trackColor={{ true: SALON_THEME.palette.bronze }}
                  />
                </View>
              )}

              <View className="flex-row items-center justify-between py-1">
                <Text className="text-xs text-muted flex-1 pr-2">
                  24h WhatsApp & Email reminder consent
                </Text>
                <Switch
                  value={reminderConsent}
                  onValueChange={setReminderConsent}
                  trackColor={{ true: SALON_THEME.palette.bronze }}
                />
              </View>

              <View className="flex-row justify-between pt-3 border-t border-taupe">
                <Pressable onPress={() => setStep(4)} className="flex-row items-center gap-1 py-2">
                  <ArrowLeft size={14} color={SALON_THEME.palette.inkMuted} />
                  <Text className="text-xs uppercase tracking-wider text-muted">Back</Text>
                </Pressable>
                <Pressable
                  onPress={handleValidateDetailsAndContinue}
                  className="bg-espresso px-6 py-3 rounded-full flex-row items-center gap-1.5"
                >
                  <Text className="text-alabaster text-xs uppercase tracking-widest">Review</Text>
                  <ArrowRight size={14} color="#FAF8F5" />
                </Pressable>
              </View>
            </View>
          )}

          {/* STEP 6 */}
          {step === 6 && selectedSlot && (
            <View className="space-y-4">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                6. Review & Confirm
              </Text>
              <View className="bg-alabaster border border-taupe rounded-2xl p-4 space-y-2">
                <Text className="text-sm font-medium text-espresso">
                  {selectedServices.map((s) => s.name).join(" + ")}
                </Text>
                <Text className="text-xs text-muted">
                  {selectedDate} · {selectedSlot.label} · with {selectedSlot.staff_name}
                </Text>
                <Text className="text-base font-medium text-espresso pt-2 border-t border-taupe">
                  Server Total: {formatCurrency(Math.max(0, totalPrice - (giftInfo?.valid ? giftInfo.balance : 0)))}
                </Text>
              </View>

              <View className="flex-row gap-2">
                <TextInput
                  value={giftCode}
                  onChangeText={setGiftCode}
                  autoCapitalize="characters"
                  placeholder="Gift Card (GFT-LUXE-2026)"
                  className="flex-1 bg-alabaster border border-taupe rounded-xl px-3 py-2.5 text-xs text-espresso"
                />
                <Pressable onPress={handleCheckGift} className="bg-surface border border-taupe px-4 rounded-xl justify-center">
                  <Text className="text-xs font-medium text-espresso">Apply</Text>
                </Pressable>
              </View>
              {giftInfo && (
                <Text className={`text-xs ${giftInfo.valid ? "text-emerald-700" : "text-red-600"}`}>
                  {giftInfo.msg}
                </Text>
              )}

              <View className="flex-row items-center justify-between">
                <Text className="text-xs text-espresso">Pay & verify now (optional)</Text>
                <Switch
                  value={payNow}
                  onValueChange={setPayNow}
                  trackColor={{ true: SALON_THEME.palette.bronze }}
                />
              </View>

              {policy && (
                <View className="bg-surface border border-taupe rounded-2xl p-3">
                  <Text className="text-[11px] text-muted leading-4">{policy.policy_text}</Text>
                </View>
              )}

              <View className="flex-row justify-between pt-3 border-t border-taupe">
                <Pressable onPress={() => setStep(5)} className="flex-row items-center gap-1 py-2">
                  <ArrowLeft size={14} color={SALON_THEME.palette.inkMuted} />
                  <Text className="text-xs uppercase tracking-wider text-muted">Back</Text>
                </Pressable>
                <Pressable
                  disabled={submitting}
                  onPress={handleConfirm}
                  className="bg-bronze px-6 py-3.5 rounded-full"
                >
                  <Text className="text-alabaster text-xs uppercase tracking-widest font-medium">
                    {submitting ? "Locking Slot..." : "Confirm Booking"}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* STEP 7 */}
          {step === 7 && confirmed && (
            <View className="items-center space-y-4 py-4">
              <CheckCircle2 size={44} color={SALON_THEME.palette.bronze} />
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-2xl text-espresso text-center"
              >
                Reservation Confirmed
              </Text>
              <View className="bg-surface border border-taupe px-4 py-1.5 rounded-full">
                <Text className="text-xs font-medium text-espresso">{confirmed.booking_ref}</Text>
              </View>
              <Text className="text-xs text-muted text-center">
                {confirmed.service_names.join(" + ")} with {confirmed.staff_name}
              </Text>
              <Pressable
                onPress={() => Linking.openURL(mobileApi.getIcsUrl(confirmed.id))}
                className="bg-espresso px-6 py-3.5 rounded-full flex-row items-center gap-2"
              >
                <Calendar size={14} color="#FAF8F5" />
                <Text className="text-alabaster text-xs uppercase tracking-widest">
                  Download Calendar (.ics)
                </Text>
              </Pressable>
              <Pressable onPress={() => router.push("/portal")}>
                <Text className="text-xs text-bronze underline">Manage in Portal</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
