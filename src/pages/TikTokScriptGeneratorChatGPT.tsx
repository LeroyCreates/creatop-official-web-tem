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
  <div className="border border-border/50 rounded-lg overflow-hidden">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors"
    >
      <span className="font-medium text-sm">{faq.q}</span>
      <ChevronDown className={`h-4 w-4 shrink-0 ml-2 transition-transform ${isOpen ? "rotate-180" : ""}`} />
    </button>
    {isOpen && (
      <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed">{faq.a}</div>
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

      <div className="min-h-screen bg-background pt-20">

        {/* ─── Breadcrumb ─── */}
        <nav className="border-b border-border/40 bg-muted/20" aria-label="Breadcrumb">
          <div className="max-w-4xl mx-auto px-4 py-3">
            <ol className="flex items-center gap-2 text-sm text-muted-foreground">
              <li><LocalizedLink to="/" className="hover:text-foreground transition-colors">Home</LocalizedLink></li>
              <li className="text-muted-foreground/50">/</li>
              <li className="text-foreground font-medium truncate">TikTok Script Generator vs ChatGPT</li>
            </ol>
          </div>
        </nav>

        {/* ─── Hero ─── */}
        <section className="max-w-4xl mx-auto px-4 pt-12 pb-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/10 text-violet-600 text-xs font-medium mb-6">
            <Zap className="h-3 w-3" />
            TikTok-Specific AI vs General AI
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
            Using ChatGPT for TikTok Scripts?
            <span className="text-violet-600"> Here's What You're Missing.</span>
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed max-w-2xl mx-auto mb-8">
            ChatGPT is great at writing. But it has never watched a TikTok video — and it has no idea which hooks, structures, and CTAs are actually converting for TikTok Shop sellers this week. Creatop does.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <LocalizedLink
              to="/tools/script-generator"
              className="inline-flex items-center gap-2 px-6 py-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium text-sm"
            >
              <Sparkles className="h-4 w-4" />
              Try Creatop Free — No Card Required
              <ArrowRight className="h-4 w-4" />
            </LocalizedLink>
            <LocalizedLink
              to="/free-tools"
              className="inline-flex items-center gap-2 px-6 py-3 border border-border rounded-lg hover:bg-muted/30 transition-colors text-sm font-medium"
            >
              Browse 14 Free Tools
            </LocalizedLink>
          </div>
        </section>

        {/* ─── The core problem ─── */}
        <section className="border-t border-border/40">
          <div className="max-w-4xl mx-auto px-4 py-12">
            <h2 className="text-xl font-semibold mb-8 text-center">The Problem With Using ChatGPT for TikTok</h2>
            <div className="grid sm:grid-cols-3 gap-6">
              {[
                {
                  icon: <Target className="h-5 w-5 text-orange-500" />,
                  title: "No platform context",
                  text: "ChatGPT doesn't know what's going viral on TikTok right now. It can't tell you which hook structure is driving saves in the beauty niche this month.",
                },
                {
                  icon: <TrendingUp className="h-5 w-5 text-orange-500" />,
                  title: "Generic output",
                  text: "Without real TikTok video data to reference, ChatGPT produces scripts that sound good but miss the specific rhythm, pacing, and CTA patterns TikTok's algorithm rewards.",
                },
                {
                  icon: <Zap className="h-5 w-5 text-orange-500" />,
                  title: "No commerce intent",
                  text: "ChatGPT has no concept of TikTok Shop, affiliate commission structure, or product-demo video formats. It treats TikTok like any other social platform.",
                },
              ].map((item, i) => (
                <div key={i} className="rounded-xl border border-border/50 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    {item.icon}
                    <h3 className="font-semibold text-sm">{item.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Comparison Table ─── */}
        <section className="border-t border-border/40 bg-muted/10">
          <div className="max-w-3xl mx-auto px-4 py-12">
            <h2 className="text-xl font-semibold mb-8 text-center">Feature Comparison</h2>
            <div className="rounded-xl border border-border/50 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/30">
                    <th className="text-left px-4 py-3 font-medium">Feature</th>
                    <th className="text-center px-4 py-3 font-medium">ChatGPT</th>
                    <th className="text-center px-4 py-3 font-medium text-violet-600">Creatop</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} className={`border-b border-border/30 ${i % 2 === 0 ? "" : "bg-muted/5"}`}>
                      <td className="px-4 py-3 text-muted-foreground">{row.feature}</td>
                      <td className="px-4 py-3 text-center">
                        {row.chatgpt
                          ? <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                          : <XCircle className="h-4 w-4 text-muted-foreground/40 mx-auto" />}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {row.creatop
                          ? <CheckCircle2 className="h-4 w-4 text-violet-500 mx-auto" />
                          : <XCircle className="h-4 w-4 text-muted-foreground/40 mx-auto" />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ─── How Creatop Works ─── */}
        <section className="border-t border-border/40">
          <div className="max-w-3xl mx-auto px-4 py-12">
            <h2 className="text-xl font-semibold mb-8">How Creatop Generates TikTok Scripts</h2>
            <ol className="space-y-5">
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
              ].map((item) => (
                <li key={item.step} className="flex gap-4 items-start">
                  <span className="flex-shrink-0 w-8 h-8 rounded-full bg-violet-600 text-white flex items-center justify-center text-sm font-semibold">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="font-semibold text-sm mb-1">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ─── CTA ─── */}
        <section className="border-t border-border/40 bg-gradient-to-r from-violet-500/5 via-purple-500/5 to-pink-500/5">
          <div className="max-w-3xl mx-auto px-4 py-12 text-center">
            <Sparkles className="h-8 w-8 mx-auto mb-3 text-violet-500" />
            <h2 className="text-xl font-semibold mb-3">Ready to Write Scripts That Convert?</h2>
            <p className="text-sm text-muted-foreground mb-6 max-w-lg mx-auto">
              Stop prompting ChatGPT to guess what works on TikTok. Start with a real winning video — and a script modelled on what's actually converting.
            </p>
            <LocalizedLink
              to="/tools/script-generator"
              className="inline-flex items-center gap-2 px-6 py-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium text-sm"
            >
              <Sparkles className="h-4 w-4" />
              Try Script Generator Free
              <ArrowRight className="h-4 w-4" />
            </LocalizedLink>
            <p className="text-xs text-muted-foreground mt-3">60 free credits · No credit card required</p>
          </div>
        </section>

        {/* ─── FAQ ─── */}
        <section className="border-t border-border/40 bg-muted/10">
          <div className="max-w-3xl mx-auto px-4 py-12">
            <h2 className="text-xl font-semibold mb-6">Frequently Asked Questions</h2>
            <div className="space-y-2">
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
        <section className="border-t border-border/40">
          <div className="max-w-4xl mx-auto px-4 py-10">
            <p className="text-sm font-medium mb-4">Also try these free TikTok tools</p>
            <div className="flex flex-wrap gap-3">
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/60 text-xs text-muted-foreground hover:text-violet-600 hover:border-violet-300 transition-colors"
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
