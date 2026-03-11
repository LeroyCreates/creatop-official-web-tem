import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { translations } from "@/locales/translations";

export type Language = "zh-CN" | "en" | "id" | "fr" | "ja" | "es" | "de" | "pt" | "ru" | "ar";

type TranslationType = typeof translations[Language];

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationType;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Map browser language codes to supported languages
const mapBrowserLanguage = (browserLang: string): Language => {
  const lang = browserLang.toLowerCase();
  
  if (lang.startsWith('zh')) return 'zh-CN';
  if (lang.startsWith('en')) return 'en';
  if (lang.startsWith('id')) return 'id';
  if (lang.startsWith('fr')) return 'fr';
  if (lang.startsWith('ja')) return 'ja';
  if (lang.startsWith('es')) return 'es';
  if (lang.startsWith('de')) return 'de';
  if (lang.startsWith('pt')) return 'pt';
  if (lang.startsWith('ru')) return 'ru';
  if (lang.startsWith('ar')) return 'ar';
  
  return 'zh-CN'; // Default fallback
};

// Detect initial language
const detectInitialLanguage = (): Language => {
  // Keep the marketing experience English-first by default.
  const savedLang = localStorage.getItem('language');
  if (savedLang && (savedLang as Language)) {
    return savedLang as Language;
  }

  const browserLang = navigator.language || navigator.languages?.[0] || 'en';
  return mapBrowserLanguage(browserLang) === 'zh-CN' ? 'en' : mapBrowserLanguage(browserLang);
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>(detectInitialLanguage);

  // Save to localStorage when language changes
  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: translations[language] as TranslationType }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
