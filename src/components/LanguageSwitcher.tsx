import { Globe, ChevronDown, Check } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useLanguage, type Language } from "@/contexts/LanguageContext";
import { getLocalizedPath, stripLangPrefix } from "@/utils/i18n";

const languages = [
  { code: "zh-CN" as Language, name: "简体中文" },
  { code: "en" as Language, name: "English" },
  { code: "id" as Language, name: "Bahasa Indonesia" },
  { code: "fr" as Language, name: "Français" },
  { code: "ja" as Language, name: "日本語" },
  { code: "es" as Language, name: "Español" },
  { code: "de" as Language, name: "Deutsch" },
  { code: "pt" as Language, name: "Português" },
  { code: "ru" as Language, name: "Русский" },
  { code: "ar" as Language, name: "العربية" },
];

interface LanguageSwitcherProps {
  /** Renders as a full-width menu row (for mobile hamburger) */
  mobile?: boolean;
}

export const LanguageSwitcher = ({ mobile = false }: LanguageSwitcherProps) => {
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const currentLang = languages.find(l => l.code === language);

  const handleSwitch = (targetLang: Language) => {
    if (targetLang === language) return;
    // Get the current path without language prefix, then rebuild with the new language
    const cleanPath = stripLangPrefix(location.pathname);
    const newPath = getLocalizedPath(cleanPath, targetLang);
    setLanguage(targetLang);
    navigate(newPath + location.search + location.hash);
  };

  if (mobile) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted min-h-[44px]">
            <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="flex-1 text-left">{currentLang?.name ?? "Language"}</span>
            <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" sideOffset={4} className="w-52">
          {languages.map((lang) => (
            <DropdownMenuItem
              key={lang.code}
              onClick={() => handleSwitch(lang.code)}
              className="cursor-pointer flex items-center justify-between"
            >
              <span>{lang.name}</span>
              {lang.code === language && <Check className="h-3.5 w-3.5 text-primary" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Globe className="h-4 w-4" />
          <span className="hidden md:inline">{currentLang?.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => handleSwitch(lang.code)}
            className="cursor-pointer flex items-center justify-between"
          >
            <span>{lang.name}</span>
            {lang.code === language && <Check className="h-3.5 w-3.5 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
