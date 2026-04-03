import type { Language } from "@/contexts/LanguageContext";

/** URL prefix → Language code mapping */
export const LANG_PREFIX_MAP: Record<string, Language> = {
  zh: "zh-CN",
  en: "en",
  id: "id",
  fr: "fr",
  ja: "ja",
  es: "es",
  de: "de",
  pt: "pt",
  ru: "ru",
  ar: "ar",
};

/** Language code → URL prefix mapping */
export const LANG_TO_PREFIX: Record<Language, string> = {
  "zh-CN": "zh",
  en: "en",
  id: "id",
  fr: "fr",
  ja: "ja",
  es: "es",
  de: "de",
  pt: "pt",
  ru: "ru",
  ar: "ar",
};

/** Language code → HTML lang attribute */
export const LANG_TO_HTML: Record<Language, string> = {
  "zh-CN": "zh-Hans",
  en: "en",
  id: "id",
  fr: "fr",
  ja: "ja",
  es: "es",
  de: "de",
  pt: "pt",
  ru: "ru",
  ar: "ar",
};

/** Language code → hreflang value */
export const LANG_TO_HREFLANG: Record<Language, string> = {
  "zh-CN": "zh-Hans",
  en: "en",
  id: "id",
  fr: "fr",
  ja: "ja",
  es: "es",
  de: "de",
  pt: "pt",
  ru: "ru",
  ar: "ar",
};

/** Language code → OG locale */
export const LANG_TO_OG_LOCALE: Record<Language, string> = {
  "zh-CN": "zh_CN",
  en: "en_US",
  id: "id_ID",
  fr: "fr_FR",
  ja: "ja_JP",
  es: "es_ES",
  de: "de_DE",
  pt: "pt_BR",
  ru: "ru_RU",
  ar: "ar_SA",
};

export const DEFAULT_LANGUAGE: Language = "en";
export const SUPPORTED_PREFIXES = Object.keys(LANG_PREFIX_MAP);

/** Extract language from URL pathname. Returns undefined if no valid prefix found. */
export function getLanguageFromPath(pathname: string): Language | undefined {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return undefined;
  const firstSegment = segments[0];
  return LANG_PREFIX_MAP[firstSegment];
}

/** Remove language prefix from pathname */
export function stripLangPrefix(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return "/";
  const firstSegment = segments[0];
  if (LANG_PREFIX_MAP[firstSegment]) {
    const rest = segments.slice(1).join("/");
    return "/" + rest;
  }
  return pathname;
}

/** Generate a localized path. English (default) gets no prefix. */
export function getLocalizedPath(path: string, lang: Language): string {
  const cleanPath = stripLangPrefix(path);
  if (lang === DEFAULT_LANGUAGE) return cleanPath || "/";
  const prefix = LANG_TO_PREFIX[lang];
  if (cleanPath === "/") return `/${prefix}`;
  return `/${prefix}${cleanPath}`;
}

/** Check if a path segment is a valid language prefix */
export function isLangPrefix(segment: string): boolean {
  return segment in LANG_PREFIX_MAP;
}

/** RTL languages */
export function isRTL(lang: Language): boolean {
  return lang === "ar";
}
