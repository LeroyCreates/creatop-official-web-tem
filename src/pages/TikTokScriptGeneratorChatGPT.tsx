import { useState } from "react";
import { SEOHead } from "@/components/SEOHead";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LocalizedLink } from "@/components/LocalizedLink";
import { ArrowRight, CheckCircle2, XCircle, ChevronDown, Sparkles, Zap, Target, TrendingUp } from "lucide-react";

/* ─── FAQ accordion ─── */
const faqs = [
  {
    q: "Can ChatGPT write TikTok scripts?",
    a: "Yes — ChatGPT can write TikTok scripts if you provide detailed prompts. However, it has no knowledge of which hooks or structures are actually performing on TikTok right now, so the output can feel generic. Creatop solves this by analysing real viral TikTok videos first, then generating scripts modelled on proven patterns.",
  },
  {
    q: "What's the difference between ChatGPT and Creatop for TikTok?",
    a: "ChatGPT is a general-purpose language model. Creatop is purpose-built for TikTok Shop content: it decodes viral video structures, identifies hooks, pacing, and CTA patterns from real top-performing videos, then generates shoot-ready scripts tailored to your specific product or niche.",
  },
  {
    q: "Is Creatop free to use?",
    a: "Creatop offers a free plan with 60 credits — enough to analyse 3 videos and generate multiple scripts. Paid plans start at $16.99/month for TikTok Shop teams who need higher volume.",
  },
  {
    q: "Does Creatop work for TikTok Shop sellers?",
    a: "Yes. Creatop is specifically designed for TikTok Shop sellers and affiliate creators. It supports product-link input, niche-specific hook generation, and script formats optimised for commerce — including LIVE selling scripts, short-form product demos, and 60-second review formats.",
  },
  {
    q: "Can I use ChatGPT with Creatop together?",
    a: "Absolutely. Many creators use Creatop to identify winning video structures and generate the initial script framework, then optionally refine tone or language in ChatGPT. Creatop handles the TikTok-specific research and structure; ChatGPT can help with personalisation.",
  },
];

const FAQItem = ({ faq, isOpen, onToggle }: { faq: typeof faqs[0]; isOpen: boolean; onToggle: () => void }) => (
  <div className="overflow-hidden rounded-xl border border-border/50 bg-background shadow-sm transition-shadow hover:shadow-md">
    <button
      onClick={onToggle}
      className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-muted/20"
    >
      <span className="font-semibold text-sm pr-4">{faq.q}</span>
      <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
    </button>
    {isOpen && (
      <div className="border-t border-border/30 px-5 py-4 text-sm text-muted-foreground leading-relaxed bg-muted/[0.03]">
        {faq.a}
      </div>
    )}
  </div>
);

/* ─── Comparison table data ─── */
const rows = [
  { feature: "Knows current TikTok viral trends", chatgpt: false, creatop: true },
  { feature: "Analyses real winning TikTok videos", chatgpt: false, creatop: true },
  { feature: "Identifies 'Golden 3 Second' hooks", chatgpt: false, creatop: true },
  { feature: "Generates shoot-ready scripts", chatgpt: true, creatop: true },
  { feature: "TikTok Shop product-link input", chatgpt: false, creatop: true },
  { feature: "Niche-specific CTA patterns", chatgpt: false, creatop: true },
  { feature: "Banned words checker built-in", chatgpt: false, creatop: true },
  { feature: "LIVE selling script support", chatgpt: false, creatop: true },
  { feature: "Free to start", chatgpt: true, creatop: true },
];

/* ─── Structured data ─── */
const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "TikTok Script Generator vs ChatGPT: What TikTok Shop Sellers Actually Need",
  description:
    "ChatGPT can write TikTok scripts — but it doesn't know which hooks are going viral this week. Here's why TikTok Shop sellers switch to Creatop for content that converts.",
  url: "https://www.creatop.ai/tiktok-script-generator-chatgpt",
  publisher: {
    "@type": "Organization",
    name: "Creatop.ai",
    url: "https://www.creatop.ai",
  },
};

export default function TikTokScriptGeneratorChatGPT() {
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  return (
    <>
      <SEOHead
        title="TikTok Script Generator vs ChatGPT — Why TikTok Shop Sellers Choose Creatop"
        description="ChatGPT can write TikTok scripts, but it doesn't know which hooks are going viral right now. Creatop analyses real winning TikTok videos first, then generates shoot-ready scripts for your product. Free to start."
        canonical="/tiktok-script-generator-chatgpt"
        keywords={[
          "tiktok script generator chatgpt",
          "chatgpt tiktok script",
          "use chatgpt for tiktok",
          "chatgpt tiktok shop script",
          "ai tiktok script generator",
          "tiktok script generator free",
          "chatgpt vs creatop tiktok",
          "tiktok script generator alternative to chatgpt",
        ]}
        structuredData={[faqSchema, articleSchema]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "TikTok Script Generator vs ChatGPT", url: "/tiktok-script-generator-chatgpt" },
        ]}
      />

      <Navbar />

      <div className="bg-background pt-20">

        {/* ─── Breadcrumb ─── */}
        <nav className="border-b border-border/40 bg-muted/20" aria-label="Breadcrumb">
          <div className="max-w-5xl mx-auto px-4 py-3">
            <ol className="flex items-center gap-2 text-sm text-muted-foreground">
              <li><LocalizedLink to="/" className="hover:text-foreground transition-colors">Home</LocalizedLink></li>
              <li className="text-muted-foreground/40">/</li>
              <li className="text-foreground font-medium truncate">TikTok Script Generator vs ChatGPT</li>
            </ol>
          </div>
        </nav>

        {/* ─── Hero ─── */}
        <section className="relative overflow-hidden border-b border-border/40 bg-gradient-to-br from-violet-500/[0.08] via-background to-background text-center">
          {/* Glow blobs */}
          <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-64 w-[700px] rounded-full bg-violet-400/[0.12] blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-48 w-64 rounded-full bg-purple-400/[0.08] blur-3xl" />

          <div className="relative max-w-3xl mx-auto px-4 pt-16 pb-14">
            {/* Badge */}
            <span className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold text-violet-600">
              <Zap className="h-3 w-3" />
              TikTok-Specific AI vs General AI
            </span>

            {/* H1 */}
            <h1 className="mt-3 text-[2rem] sm:text-[2.75rem] font-extrabold leading-tight tracking-tight text-foreground">
              Using ChatGPT for TikTok Scripts?
              <br />
              <span className="bg-gradient-to-r from-violet-600 to-purple-500 bg-clip-text text-transparent">
                Here's What You're Missing.
              </span>
            </h1>

            <p className="mt-5 text-base text-muted-foreground leading-relaxed max-w-xl mx-auto mb-8">
              ChatGPT is great at writing. But it has never watched a TikTok video — and it has no idea which hooks, structures, and CTAs are actually converting for TikTok Shop sellers this week. Creatop does.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <LocalizedLink
                to="/tools/script-generator"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-violet-700 px-7 py-3.5 font-semibold text-white shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 hover:-translate-y-0.5 transition-all text-sm"
              >
                <Sparkles className="h-4 w-4" />
                Try Creatop Free — No Card Required
                <ArrowRight className="h-4 w-4" />
              </LocalizedLink>
              <LocalizedLink
                to="/free-tools"
                className="inline-flex items-center gap-2 rounded-xl border border-border/70 bg-background/80 px-6 py-3.5 font-medium text-sm text-foreground hover:bg-muted/30 hover:border-border transition-colors shadow-sm"
              >
                Browse 14 Free Tools
              </LocalizedLink>
            </div>
          </div>
        </section>

        {/* ─── The core problem ─── */}
        <section className="border-b border-border/40 bg-muted/[0.03]">
          <div className="max-w-5xl mx-auto px-4 py-14">
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-bold text-foreground">The Problem With Using ChatGPT for TikTok</h2>
              <p className="mt-2 text-sm text-muted-foreground">Three gaps that cost TikTok Shop sellers views and conversions every day</p>
            </div>
            <div className="grid sm:grid-cols-3 gap-5">
              {[
                {
                  icon: <Target className="h-5 w-5 text-orange-500" />,
                  iconBg: "bg-orange-500/10",
                  title: "No platform context",
                  text: "ChatGPT doesn't know what's going viral on TikTok right now. It can't tell you which hook structure is driving saves in the beauty niche this month.",
                  num: "01",
                },
                {
                  icon: <TrendingUp className="h-5 w-5 text-amber-500" />,
                  iconBg: "bg-amber-500/10",
                  title: "Generic output",
                  text: "Without real TikTok video data to reference, ChatGPT produces scripts that sound good but miss the specific rhythm, pacing, and CTA patterns TikTok's algorithm rewards.",
                  num: "02",
                },
                {
                  icon: <Zap className="h-5 w-5 text-red-500" />,
                  iconBg: "bg-red-500/10",
                  title: "No commerce intent",
                  text: "ChatGPT has no concept of TikTok Shop, affiliate commission structure, or product-demo video formats. It treats TikTok like any other social platform.",
                  num: "03",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="group relative rounded-2xl border border-border/50 bg-background p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all"
                >
                  {/* Corner number */}
                  <span className="absolute top-4 right-4 text-xs font-bold text-muted-foreground/25 select-none">{item.num}</span>
                  {/* Icon */}
                  <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl ${item.iconBg}`}>
                    {item.icon}
                  </div>
                  <h3 className="font-bold text-sm text-foreground mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Comparison Table ─── */}
        <section className="border-b border-border/40">
          <div className="max-w-3xl mx-auto px-4 py-14">
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-bold text-foreground">Feature Comparison</h2>
              <p className="mt-2 text-sm text-muted-foreground">Side by side — what ChatGPT can and can't do for TikTok creators</p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border/60 shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="bg-muted/30 text-left px-5 py-3.5 font-semibold text-foreground">Feature</th>
                    <th className="bg-muted/30 text-center px-5 py-3.5 font-semibold text-muted-foreground w-28">ChatGPT</th>
                    <th className="bg-gradient-to-b from-violet-500/10 to-violet-500/5 text-center px-5 py-3.5 font-bold text-violet-600 w-28">
                      Creatop ✦
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr
                      key={i}
                      className={`border-b border-border/20 transition-colors hover:bg-muted/10 ${i === rows.length - 1 ? "border-b-0" : ""}`}
                    >
                      <td className="px-5 py-3.5 text-sm text-foreground/80">{row.feature}</td>
                      <td className="px-5 py-3.5 text-center">
                        {row.chatgpt
                          ? <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                          : <XCircle className="h-4 w-4 text-muted-foreground/30 mx-auto" />}
                      </td>
                      <td className="px-5 py-3.5 text-center bg-violet-500/[0.03]">
                        {row.creatop
                          ? <CheckCircle2 className="h-4 w-4 text-violet-500 mx-auto" />
                          : <XCircle className="h-4 w-4 text-muted-foreground/30 mx-auto" />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ─── How Creatop Works ─── */}
        <section className="border-b border-border/40 bg-muted/[0.03]">
          <div className="max-w-3xl mx-auto px-4 py-14">
            <div className="mb-10">
              <h2 className="text-2xl font-bold text-foreground">How Creatop Generates TikTok Scripts</h2>
              <p className="mt-2 text-sm text-muted-foreground">From a real viral video to a shoot-ready script — in under 60 seconds</p>
            </div>
            <ol className="relative space-y-0">
              {/* Vertical connector line */}
              <div className="absolute left-[17px] top-9 bottom-9 w-px bg-gradient-to-b from-violet-500/40 to-violet-500/0 hidden sm:block" />
              {[
                {
                  step: "1",
                  title: "Analyse a winning video",
                  text: "Paste any viral TikTok URL. Creatop's AI breaks down the hook structure, pacing, visual cues, and CTAs — the exact elements making that video perform.",
                },
                {
                  step: "2",
                  title: "Generate a product-specific script",
                  text: "Enter your product link or description. Creatop applies the winning video's proven structure to your product and generates a shoot-ready script in seconds.",
                },
                {
                  step: "3",
                  title: "Check and refine",
                  text: "The script passes through Creatop's banned-words filter automatically. Adjust tone, length, and format — then hand it directly to your creator or film it yourself.",
                },
              ].map((item, i) => (
                <li key={item.step} className="relative flex gap-5 items-start pb-8 last:pb-0">
                  {/* Step badge */}
                  <span className="relative z-10 flex-shrink-0 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-violet-700 text-white text-sm font-bold shadow-md shadow-violet-500/20">
                    {item.step}
                  </span>
                  {/* Content card */}
                  <div className="flex-1 rounded-xl border border-border/50 bg-background p-4 shadow-sm">
                    <h3 className="font-bold text-sm text-foreground mb-1">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ─── CTA ─── */}
        <section className="relative overflow-hidden border-b border-border/40">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 via-purple-500/5 to-pink-500/5 pointer-events-none" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-32 rounded-full bg-violet-400/10 blur-3xl pointer-events-none" />
          <div className="relative max-w-3xl mx-auto px-4 py-14 text-center">
            <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-violet-700 shadow-xl shadow-violet-500/30">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-2xl font-extrabold text-foreground mb-3">Ready to Write Scripts That Convert?</h2>
            <p className="text-[15px] text-muted-foreground mb-8 max-w-md mx-auto leading-relaxed">
              Stop prompting ChatGPT to guess what works on TikTok. Start with a real winning video — and a script modelled on what's actually converting.
            </p>
            <LocalizedLink
              to="/tools/script-generator"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-violet-700 px-8 py-3.5 font-bold text-white shadow-xl shadow-violet-500/30 hover:shadow-violet-500/50 hover:-translate-y-0.5 transition-all text-sm"
            >
              <Sparkles className="h-4 w-4" />
              Try Script Generator Free
              <ArrowRight className="h-4 w-4" />
            </LocalizedLink>
            <p className="mt-3 text-xs text-muted-foreground">60 free credits · No credit card required</p>
          </div>
        </section>

        {/* ─── FAQ ─── */}
        <section className="border-b border-border/40 bg-muted/[0.03]">
          <div className="max-w-3xl mx-auto px-4 py-14">
            <h2 className="text-2xl font-bold text-foreground mb-8">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {faqs.map((faq, i) => (
                <FAQItem
                  key={i}
                  faq={faq}
                  isOpen={openFAQ === i}
                  onToggle={() => setOpenFAQ(openFAQ === i ? null : i)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ─── Related free tools footer ─── */}
        <section>
          <div className="max-w-5xl mx-auto px-4 py-10">
            <p className="text-sm font-semibold text-foreground mb-4">Also try these free TikTok tools</p>
            <div className="flex flex-wrap gap-2.5">
              {[
                { label: "Banned Words Checker", to: "/free-tools/banned-words-checker" },
                { label: "Hashtag Generator", to: "/free-tools/hashtag-generator" },
                { label: "Script Timer", to: "/free-tools/script-timer" },
                { label: "Best Time to Post", to: "/free-tools/best-time-to-post" },
                { label: "Engagement Calculator", to: "/free-tools/engagement-calculator" },
              ].map((item) => (
                <LocalizedLink
                  key={item.to}
                  to={item.to}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-sm hover:text-violet-600 hover:border-violet-300 hover:shadow-md transition-all"
                >
                  {item.label}
                  <ArrowRight className="h-3 w-3" />
                </LocalizedLink>
              ))}
            </div>
          </div>
        </section>

      </div>

      <Footer />
    </>
  );
}
