import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from "lucide-react-native";
import { SALON_THEME, formatCurrency } from "@salon/theme";
import type { ConsultationQuizPayload, ConsultationQuizResponse } from "@salon/shared";
import { QUIZ_KEY, mobileApi } from "../../src/lib/api";
import { getStorageItem, setStorageItem } from "../../src/lib/storage";
import { useAuth } from "../../src/context/AuthContext";

const HAIR_TYPES = [
  "Straight & Fine",
  "Wavy, Medium Density",
  "Thick / Coarse Waves",
  "Curly & Textured",
  "Color-Treated / Sensitized",
];

const SKIN_TYPES = [
  "Normal & Balanced",
  "Dry / Dehydrated",
  "Combination & Sensitive",
  "Oily / Blemish-Prone",
  "Mature / Seeking Firmness",
];

const DESIRED_LOOKS = [
  "Effortless Gloss & Soft Layers",
  "Glass-Skin Botanical Radiance",
  "Luminous Bridal / Evening Soft Glam",
  "Clean Minimalist Nails & Care",
];

const CONCERNS = [
  "Frizz Control",
  "Dullness",
  "Volume & Lift",
  "Dehydration",
  "Redness / Sensitivity",
  "Long-Wear Event Finish",
];

const CATEGORIES = ["Hair", "Skin", "Nails", "Makeup"];

export default function MobileQuizScreen() {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<ConsultationQuizPayload>({
    hair_type: "",
    skin_type: "",
    desired_look: "",
    concerns: [],
    preferred_categories: ["Hair", "Skin"],
    notes: "",
  });
  const [result, setResult] = useState<ConsultationQuizResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getStorageItem(QUIZ_KEY).then((saved) => {
      if (saved) {
        try {
          setForm((p) => ({ ...p, ...JSON.parse(saved) }));
        } catch {
          // ignore
        }
      }
    });
    if (user) {
      mobileApi
        .getMyQuiz()
        .then((q) => {
          if (q.hair_type || q.skin_type || q.desired_look) {
            setForm({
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

  const toggleItem = (field: "concerns" | "preferred_categories", value: string) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== value) : [...prev[field], value],
      };
    });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      await setStorageItem(QUIZ_KEY, JSON.stringify(form));
      const res = await mobileApi.submitQuiz(form);
      setResult(res);
      setStep(5);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save consultation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-alabaster" edges={["top"]}>
      <ScrollView className="flex-1 px-6 py-5" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center gap-1.5">
          <Sparkles size={13} color={SALON_THEME.palette.bronze} />
          <Text className="text-bronze text-[10px] uppercase tracking-[2px] font-medium">
            Bespoke Diagnostic
          </Text>
        </View>
        <Text
          style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
          className="text-3xl text-espresso mt-1 mb-4"
        >
          Consultation Quiz
        </Text>

        {step <= 4 && (
          <View className="mb-5">
            <View className="flex-row justify-between mb-1.5">
              <Text className="text-xs text-muted uppercase tracking-wider">Step {step} of 4</Text>
              <Text className="text-xs text-bronze font-medium">{step * 25}%</Text>
            </View>
            <View className="h-1.5 bg-taupe rounded-full overflow-hidden">
              <View className="h-full bg-bronze" style={{ width: `${step * 25}%` }} />
            </View>
          </View>
        )}

        {error ? (
          <View className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200">
            <Text className="text-xs text-red-700">{error}</Text>
          </View>
        ) : null}

        <View className="bg-white border border-taupe rounded-3xl p-5 space-y-4 mb-10">
          {step === 1 && (
            <View className="space-y-3">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                Your Hair Profile
              </Text>
              {HAIR_TYPES.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setForm((p) => ({ ...p, hair_type: item }))}
                  className={`p-4 rounded-2xl border ${
                    form.hair_type === item
                      ? "bg-surface border-bronze"
                      : "bg-white border-taupe"
                  }`}
                >
                  <Text className="text-sm text-espresso font-medium">{item}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {step === 2 && (
            <View className="space-y-3">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                Your Skin Sensibility
              </Text>
              {SKIN_TYPES.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setForm((p) => ({ ...p, skin_type: item }))}
                  className={`p-4 rounded-2xl border ${
                    form.skin_type === item
                      ? "bg-surface border-bronze"
                      : "bg-white border-taupe"
                  }`}
                >
                  <Text className="text-sm text-espresso font-medium">{item}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {step === 3 && (
            <View className="space-y-4">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                Desired Look & Focus
              </Text>
              {DESIRED_LOOKS.map((look) => (
                <Pressable
                  key={look}
                  onPress={() => setForm((p) => ({ ...p, desired_look: look }))}
                  className={`p-4 rounded-2xl border ${
                    form.desired_look === look
                      ? "bg-surface border-bronze"
                      : "bg-white border-taupe"
                  }`}
                >
                  <Text className="text-sm text-espresso font-medium">{look}</Text>
                </Pressable>
              ))}
              <Text className="text-xs uppercase tracking-wider text-muted pt-2">
                Preferred Categories
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const active = form.preferred_categories.includes(cat);
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => toggleItem("preferred_categories", cat)}
                      className={`px-4 py-2 rounded-full border ${
                        active ? "bg-espresso border-espresso" : "bg-alabaster border-taupe"
                      }`}
                    >
                      <Text
                        className={`text-xs uppercase tracking-wider ${
                          active ? "text-alabaster" : "text-muted"
                        }`}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {step === 4 && (
            <View className="space-y-4">
              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                Concerns & Stylist Notes
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {CONCERNS.map((c) => {
                  const active = form.concerns.includes(c);
                  return (
                    <Pressable
                      key={c}
                      onPress={() => toggleItem("concerns", c)}
                      className={`px-3.5 py-2 rounded-full border ${
                        active ? "bg-bronze border-bronze" : "bg-alabaster border-taupe"
                      }`}
                    >
                      <Text className={`text-xs ${active ? "text-white" : "text-muted"}`}>
                        {c}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                multiline
                numberOfLines={4}
                value={form.notes}
                onChangeText={(notes) => setForm((p) => ({ ...p, notes }))}
                placeholder="Allergies, fragrance preferences, or event notes..."
                placeholderTextColor="#9CA3AF"
                className="bg-alabaster border border-taupe rounded-2xl p-4 text-sm text-espresso min-h-[100px]"
              />
            </View>
          )}

          {step === 5 && result && (
            <View className="space-y-5">
              <View className="flex-row items-center gap-3 bg-surface border border-taupe rounded-2xl p-4">
                <CheckCircle2 size={22} color={SALON_THEME.palette.bronze} />
                <View className="flex-1">
                  <Text
                    style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                    className="text-lg text-espresso"
                  >
                    Profile Saved
                  </Text>
                  <Text className="text-xs text-muted">
                    Ready to attach automatically in Step 5 of booking.
                  </Text>
                </View>
              </View>

              <Text
                style={{ fontFamily: SALON_THEME.typography.mobileSerifMedium }}
                className="text-xl text-espresso"
              >
                Recommended Rituals
              </Text>
              {result.recommended_services.map((svc) => (
                <View
                  key={svc.id}
                  className="bg-alabaster border border-taupe rounded-2xl p-4 flex-row items-center justify-between"
                >
                  <View className="flex-1 pr-3">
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
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: "/book", params: { service: String(svc.id) } })
                    }
                    className="bg-espresso px-4 py-2.5 rounded-full"
                  >
                    <Text className="text-alabaster text-[11px] uppercase tracking-wider">
                      Book
                    </Text>
                  </Pressable>
                </View>
              ))}

              <Pressable
                onPress={() => setStep(1)}
                className="border border-taupe rounded-full py-3 items-center"
              >
                <Text className="text-xs uppercase tracking-widest text-espresso">
                  Retake Quiz
                </Text>
              </Pressable>
            </View>
          )}

          {step <= 4 && (
            <View className="flex-row items-center justify-between pt-4 border-t border-taupe">
              <Pressable
                disabled={step === 1}
                onPress={() => setStep((s) => Math.max(1, s - 1))}
                className="flex-row items-center gap-1.5 py-2"
              >
                <ArrowLeft size={14} color={SALON_THEME.palette.inkMuted} />
                <Text className="text-xs uppercase tracking-wider text-muted">Back</Text>
              </Pressable>

              {step < 4 ? (
                <Pressable
                  onPress={() => setStep((s) => s + 1)}
                  className="bg-espresso px-6 py-3 rounded-full flex-row items-center gap-2"
                >
                  <Text className="text-alabaster text-xs uppercase tracking-widest">Next</Text>
                  <ArrowRight size={14} color="#FAF8F5" />
                </Pressable>
              ) : (
                <Pressable
                  disabled={submitting}
                  onPress={handleSubmit}
                  className="bg-bronze px-6 py-3 rounded-full flex-row items-center gap-2"
                >
                  <Text className="text-alabaster text-xs uppercase tracking-widest">
                    {submitting ? "Saving..." : "Get Rituals"}
                  </Text>
                  <Sparkles size={14} color="#FAF8F5" />
                </Pressable>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
