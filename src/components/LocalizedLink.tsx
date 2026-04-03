import { Link, type LinkProps } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { getLocalizedPath } from "@/utils/i18n";
import { forwardRef } from "react";

interface LocalizedLinkProps extends Omit<LinkProps, "to"> {
  to: string;
}

/**
 * A wrapper around React Router's <Link> that automatically
 * adds the current language prefix to the path.
 *
 * Usage: <LocalizedLink to="/free-tools">...</LocalizedLink>
 * Output for zh-CN: /zh/free-tools
 * Output for en: /free-tools (no prefix)
 */
export const LocalizedLink = forwardRef<HTMLAnchorElement, LocalizedLinkProps>(
  ({ to, ...props }, ref) => {
    const { language } = useLanguage();
    const localizedTo = getLocalizedPath(to, language);
    return <Link ref={ref} to={localizedTo} {...props} />;
  }
);

LocalizedLink.displayName = "LocalizedLink";
