import { Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useLanguage, type Language } from "@/contexts/LanguageContext";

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

export const LanguageSwitcher = () => {
  const { language, setLanguage } = useLanguage();
  const currentLang = languages.find(l => l.code === language);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Globe className="h-4 w-4" />
          <span className="hidden md:inline">{currentLang?.flag} {currentLang?.name}</span>
          <span className="md:hidden">{currentLang?.flag}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            className="cursor-pointer"
          >
            <span className="mr-2">{lang.flag}</span>
            <span>{lang.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
