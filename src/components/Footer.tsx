import { Link } from "react-router-dom";

export const Footer = () => {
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
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-foreground/60">Product</h3>
            <ul className="mt-5 space-y-3 text-sm text-secondary-foreground/80">
              <li>
                <Link to="/" className="transition hover:text-white">
                  Homepage
                </Link>
              </li>
              <li>
                <Link to="/tools" className="transition hover:text-white">
                  AI Tools
                </Link>
              </li>
              <li>
                <Link to="/free-tools" className="transition hover:text-white">
                  Free Tools
                </Link>
              </li>
              <li>
                <a
                  href="https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white"
                >
                  Chrome Extension
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-foreground/60">Free Tools</h3>
            <ul className="mt-5 space-y-3 text-sm text-secondary-foreground/80">
              <li><Link to="/free-tools/background-remover" className="transition hover:text-white">Background Remover</Link></li>
              <li><Link to="/free-tools/image-compressor" className="transition hover:text-white">Image Compressor</Link></li>
              <li><Link to="/free-tools/hashtag-generator" className="transition hover:text-white">Hashtag Generator</Link></li>
              <li><Link to="/free-tools/engagement-calculator" className="transition hover:text-white">Engagement Calculator</Link></li>
              <li><Link to="/free-tools/banned-words-checker" className="transition hover:text-white">Banned Words Checker</Link></li>
              <li><Link to="/free-tools/best-time-to-post" className="transition hover:text-white">Best Time to Post</Link></li>
              <li><Link to="/free-tools/video-to-gif" className="transition hover:text-white">Video to GIF</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-foreground/60">Content</h3>
            <ul className="mt-5 space-y-3 text-sm text-secondary-foreground/80">
              <li>
                <Link to="/blog" className="transition hover:text-white">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="/guides" className="transition hover:text-white">
                  Guides
                </Link>
              </li>
              <li>
                <Link to="/templates" className="transition hover:text-white">
                  Templates
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-foreground/60">Company</h3>
            <ul className="mt-5 space-y-3 text-sm text-secondary-foreground/80">
              <li>
                <Link to="/privacy" className="transition hover:text-white">
                  Privacy policy
                </Link>
              </li>
              <li>
                <a href="mailto:support@razestar.com" className="transition hover:text-white">
                  support@razestar.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-sm text-secondary-foreground/65">© 2026 Razestar Tech. All rights reserved.</div>
      </div>
    </footer>
  );
};