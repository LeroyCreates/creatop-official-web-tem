import { createContext, useContext, useState, ReactNode } from "react";
import { translations } from "@/locales/translations";

export type Language = "zh-CN" | "en" | "id" | "fr" | "ja" | "es" | "de" | "pt" | "ru" | "ar";

type TranslationType = typeof translations[Language];

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationType;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>("zh-CN");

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
