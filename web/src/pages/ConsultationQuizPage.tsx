import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { formatCurrency } from "../config/theme";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import {
  translateCategory,
  translateQuizOption,
  translateServiceName,
} from "../i18n/translations";
import { api } from "../lib/api";
import type { ConsultationQuizPayload, ConsultationQuizResponse } from "../types/salon";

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

export const QUIZ_STORAGE_KEY = "salon_consultation_quiz";

export function ConsultationQuizPage() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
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
    const savedLocal = localStorage.getItem(QUIZ_STORAGE_KEY);
    if (savedLocal) {
      try {
        setForm((prev) => ({ ...prev, ...JSON.parse(savedLocal) }));
      } catch {
        // ignore
      }
    }
    if (user) {
      api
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

  const toggleArrayItem = (field: "concerns" | "preferred_categories", value: string) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((v) => v !== value) : [...prev[field], value],
      };
    });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(form));
      const res = await api.submitQuiz(form);
      setResult(res);
      setStep(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save consultation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-14 lg:py-20 animate-editorial-enter">
      <div className="text-center space-y-3 mb-12">
        <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
          <Sparkles className="w-3.5 h-3.5" />
          {t.quizPage.eyebrow}
        </span>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#1C1917]">
          {t.quizPage.title}
        </h1>
        <p className="text-sm sm:text-base text-[#57534E] max-w-xl mx-auto">
          {t.quizPage.subtitle}
        </p>
      </div>

      {/* Progress Bar */}
      {step <= 4 && (
        <div className="mb-10">
          <div className="flex justify-between text-xs uppercase tracking-[0.14em] text-[#57534E] mb-2">
            <span>{t.quizPage.stepOf.replace("{step}", String(step))}</span>
            <span>{Math.round((step / 4) * 100)}{t.quizPage.completeSuffix}</span>
          </div>
          <div className="h-1.5 bg-[#E6DFD5] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#9A7B56] transition-all duration-500"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E6DFD5] rounded-3xl p-8 sm:p-10 shadow-sm">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-editorial text-2xl text-[#1C1917]">{t.quizPage.step1Title}</h2>
              <p className="text-sm text-[#57534E] mt-1">{t.quizPage.step1Sub}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {HAIR_TYPES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, hair_type: item }))}
                  className={`text-left px-5 py-4 rounded-2xl border text-sm font-medium transition-all cursor-pointer ${
                    form.hair_type === item
                      ? "border-[#9A7B56] bg-[#F3EFE8] text-[#1C1917]"
                      : "border-[#E6DFD5] hover:border-[#9A7B56]/60 text-[#57534E]"
                  }`}
                >
                  {translateQuizOption(item, lang)}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-editorial text-2xl text-[#1C1917]">{t.quizPage.step2Title}</h2>
              <p className="text-sm text-[#57534E] mt-1">{t.quizPage.step2Sub}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SKIN_TYPES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, skin_type: item }))}
                  className={`text-left px-5 py-4 rounded-2xl border text-sm font-medium transition-all cursor-pointer ${
                    form.skin_type === item
                      ? "border-[#9A7B56] bg-[#F3EFE8] text-[#1C1917]"
                      : "border-[#E6DFD5] hover:border-[#9A7B56]/60 text-[#57534E]"
                  }`}
                >
                  {translateQuizOption(item, lang)}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="font-editorial text-2xl text-[#1C1917]">{t.quizPage.step3Title}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DESIRED_LOOKS.map((look) => (
                  <button
                    key={look}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, desired_look: look }))}
                    className={`text-left px-5 py-4 rounded-2xl border text-sm font-medium transition-all cursor-pointer ${
                      form.desired_look === look
                        ? "border-[#9A7B56] bg-[#F3EFE8] text-[#1C1917]"
                        : "border-[#E6DFD5] hover:border-[#9A7B56]/60 text-[#57534E]"
                    }`}
                  >
                    {translateQuizOption(look, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.16em] text-[#57534E] font-medium">
                {t.quizPage.preferredCategories}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {CATEGORIES.map((cat) => {
                  const active = form.preferred_categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleArrayItem("preferred_categories", cat)}
                      className={`px-5 py-2.5 rounded-full text-xs font-medium uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]"
                          : "bg-[#FAF8F5] text-[#57534E] border-[#E6DFD5]"
                      }`}
                    >
                      {translateCategory(cat, lang)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-editorial text-2xl text-[#1C1917]">{t.quizPage.step4Title}</h2>
              <p className="text-sm text-[#57534E] mt-1">{t.quizPage.step4Sub}</p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {CONCERNS.map((c) => {
                const active = form.concerns.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleArrayItem("concerns", c)}
                    className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#9A7B56] text-white border-[#9A7B56]"
                        : "bg-[#FAF8F5] text-[#57534E] border-[#E6DFD5]"
                    }`}
                  >
                    {translateQuizOption(c, lang)}
                  </button>
                );
              })}
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] text-[#57534E] font-medium mb-2">
                {t.quizPage.notesLabel}
              </label>
              <textarea
                rows={4}
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder={t.quizPage.notesPlaceholder}
                className="w-full rounded-2xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-3 text-sm focus:outline-none focus:border-[#9A7B56]"
              />
            </div>
          </div>
        )}

        {step === 5 && result && (
          <div className="space-y-8">
            <div className="flex items-start gap-4 p-5 rounded-2xl bg-[#F3EFE8] border border-[#E6DFD5]">
              <CheckCircle2 className="w-6 h-6 text-[#9A7B56] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-editorial text-2xl text-[#1C1917]">
                  {t.quizPage.savedTitle}
                </h2>
                <p className="text-sm text-[#57534E] mt-1">
                  {user ? t.quizPage.savedSubAuth : t.quizPage.savedSubGuest}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-2xl border border-[#E6DFD5]">
                <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">{t.quizPage.hairLabel}</p>
                <p className="font-medium mt-1">{result.hair_type ? translateQuizOption(result.hair_type, lang) : t.quizPage.notSpecified}</p>
              </div>
              <div className="p-4 rounded-2xl border border-[#E6DFD5]">
                <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">{t.quizPage.skinLabel}</p>
                <p className="font-medium mt-1">{result.skin_type ? translateQuizOption(result.skin_type, lang) : t.quizPage.notSpecified}</p>
              </div>
              <div className="p-4 rounded-2xl border border-[#E6DFD5]">
                <p className="text-[11px] uppercase tracking-wider text-[#9A7B56]">{t.quizPage.desiredLookLabel}</p>
                <p className="font-medium mt-1">{result.desired_look ? translateQuizOption(result.desired_look, lang) : t.quizPage.tailored}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-editorial text-2xl text-[#1C1917]">{t.quizPage.recommendedTitle}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {result.recommended_services.map((svc) => (
                  <div
                    key={svc.id}
                    className="p-5 rounded-2xl border border-[#E6DFD5] bg-[#FAF8F5] flex items-center justify-between gap-4"
                  >
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-[#9A7B56] font-medium">
                        {translateCategory(svc.category, lang)}
                      </span>
                      <p className="font-editorial text-lg text-[#1C1917]">{translateServiceName(svc.name, lang)}</p>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {formatCurrency(svc.price)} · {svc.duration_minutes} {t.home.minSuffix}
                      </p>
                    </div>
                    <Link
                      to={`/book?service=${svc.id}`}
                      className="shrink-0 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-[11px] uppercase tracking-[0.12em] px-4 py-2.5 rounded-full transition-colors"
                    >
                      {t.home.book}
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to={`/book${result.recommended_services[0] ? `?service=${result.recommended_services[0].id}` : ""}`}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-7 py-3.5 rounded-full transition-colors"
              >
                {t.quizPage.proceedToBooking} <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-medium uppercase tracking-[0.14em] px-6 py-3.5 rounded-full border border-[#E6DFD5] hover:border-[#9A7B56] cursor-pointer"
              >
                {t.quizPage.retakeQuiz}
              </button>
            </div>
          </div>
        )}

        {/* Navigation Footer for Steps 1..4 */}
        {step <= 4 && (
          <div className="flex items-center justify-between pt-8 mt-8 border-t border-[#E6DFD5]">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#57534E] hover:text-[#1C1917] disabled:opacity-30 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> {t.common.previous}
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-2 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-7 py-3.5 rounded-full transition-colors cursor-pointer"
              >
                {t.common.continue} <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 bg-[#9A7B56] hover:bg-[#7E6242] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-8 py-3.5 rounded-full transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? t.quizPage.personalizing : t.quizPage.saveAndView}
                <Sparkles className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
