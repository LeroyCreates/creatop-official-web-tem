import { LocalizedLink } from "@/components/LocalizedLink";
import { useLanguage } from "@/contexts/LanguageContext";

export const Footer = () => {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-border/70 bg-secondary text-secondary-foreground pb-safe">
      <div className="container mx-auto px-6 py-16 lg:px-20">
        {/* Logo */}
        <div className="mb-10 flex items-center gap-3">
          <img src="/logo.png" alt="Creatop.ai" className="h-9 w-9 object-contain" />
          <span className="text-lg font-semibold text-secondary-foreground">Creatop.ai</span>
        </div>

        {/* Links grid: 1 col mobile → 2 col tablet → 4 col desktop */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-foreground/60">{t.footer.product}</h3>
            <ul className="mt-5 space-y-3 text-sm text-secondary-foreground/80">
              <li>
                <LocalizedLink to="/" className="transition hover:text-white">
                  {t.footer.homepage}
                </LocalizedLink>
              </li>
              <li>
                <LocalizedLink to="/tools" className="transition hover:text-white">
                  {t.footer.aiTools}
                </LocalizedLink>
              </li>
              <li>
                <LocalizedLink to="/free-tools" className="transition hover:text-white">
                  {t.footer.freeTools}
                </LocalizedLink>
              </li>
              <li>
                <a
                  href="https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white"
                >
                  {t.footer.chromeExtension}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-foreground/60">{t.footer.freeToolsTitle}</h3>
            <ul className="mt-5 space-y-3 text-sm text-secondary-foreground/80">
              <li><LocalizedLink to="/free-tools/background-remover" className="transition hover:text-white">{t.footer.backgroundRemover || "Background Remover"}</LocalizedLink></li>
              <li><LocalizedLink to="/free-tools/image-compressor" className="transition hover:text-white">{t.footer.imageCompressor || "Image Compressor"}</LocalizedLink></li>
              <li><LocalizedLink to="/free-tools/hashtag-generator" className="transition hover:text-white">{t.footer.hashtagGenerator || "Hashtag Generator"}</LocalizedLink></li>
              <li><LocalizedLink to="/free-tools/engagement-calculator" className="transition hover:text-white">{t.footer.engagementCalculator || "Engagement Calculator"}</LocalizedLink></li>
              <li><LocalizedLink to="/free-tools/banned-words-checker" className="transition hover:text-white">{t.footer.bannedWordsChecker || "Banned Words Checker"}</LocalizedLink></li>
              <li><LocalizedLink to="/free-tools/best-time-to-post" className="transition hover:text-white">{t.footer.bestTimeToPost || "Best Time to Post"}</LocalizedLink></li>
              <li><LocalizedLink to="/free-tools/video-to-gif" className="transition hover:text-white">{t.footer.videoToGif || "Video to GIF"}</LocalizedLink></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-foreground/60">{t.footer.content}</h3>
            <ul className="mt-5 space-y-3 text-sm text-secondary-foreground/80">
              <li>
                <LocalizedLink to="/blog" className="transition hover:text-white">
                  {t.footer.blog}
                </LocalizedLink>
              </li>
              <li>
                <LocalizedLink to="/guides" className="transition hover:text-white">
                  {t.footer.guides}
                </LocalizedLink>
              </li>
              <li>
                <LocalizedLink to="/templates" className="transition hover:text-white">
                  {t.footer.templates}
                </LocalizedLink>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-foreground/60">{t.footer.company}</h3>
            <ul className="mt-5 space-y-3 text-sm text-secondary-foreground/80">
              <li>
                <LocalizedLink to="/privacy" className="transition hover:text-white">
                  {t.footer.privacyPolicy}
                </LocalizedLink>
              </li>
              <li>
                <a href="mailto:support@razestar.com" className="transition hover:text-white">
                  support@razestar.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-sm text-secondary-foreground/65">{t.footer.copyright}</div>
      </div>
    </footer>
  );
};