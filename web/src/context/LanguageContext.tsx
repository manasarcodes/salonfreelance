import React, { createContext, useContext, useEffect, useState } from "react";
import { TRANSLATIONS, type Language, type TranslationDictionary } from "../i18n/translations";

const LANG_STORAGE_KEY = "lumiere_language";

interface LanguageContextValue {
  lang: Language;
  isKn: boolean;
  setLang: (lang: Language) => void;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === "kn" ? "kn" : "en";
    } catch {
      return "en";
    }
  });

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang === "kn" ? "kn" : "en";
    document.title = t.meta.title;
  }, [lang, t.meta.title]);

  return (
    <LanguageContext.Provider value={{ lang, isKn: lang === "kn", setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
