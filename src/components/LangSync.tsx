import { useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { LANG_PREFIX_MAP, DEFAULT_LANGUAGE } from "@/utils/i18n";

interface LangSyncProps {
  /** The language prefix extracted from the URL (e.g. "zh", "ja"). Undefined = default language. */
  urlLang?: string;
}

/**
 * Syncs the URL language prefix with LanguageContext.
 * Placed inside the router so it can read route params.
 */
export const LangSync = ({ urlLang }: LangSyncProps) => {
  const { language, setLanguage } = useLanguage();

  useEffect(() => {
    const targetLang = urlLang ? LANG_PREFIX_MAP[urlLang] : DEFAULT_LANGUAGE;
    if (targetLang && targetLang !== language) {
      setLanguage(targetLang);
    }
  }, [urlLang]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
};
