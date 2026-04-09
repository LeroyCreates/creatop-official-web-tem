import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, X } from "lucide-react";
import { LocalizedLink } from "@/components/LocalizedLink";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useLanguage } from "@/contexts/LanguageContext";

export const Pricing = () => {
  const { t } = useLanguage();
  const headerReveal = useScrollReveal({ threshold: 0.2 });
  const card0 = useScrollReveal({ threshold: 0.1, delay: 0 });
  const card1 = useScrollReveal({ threshold: 0.1, delay: 120 });
  const card2 = useScrollReveal({ threshold: 0.1, delay: 240 });
  const cardReveals = [card0, card1, card2];

  const plans = [
    {
      name: "Free",
      period: `60 ${t.pricing.credits}`,
      price: "$0",
      features: [
        { text: `${t.pricing.features.analysis} (${t.pricing.analysisCount.free})`, included: true },
        { text: t.pricing.features.download, included: true },
        { text: `100 ${t.pricing.features.storage}`, included: true },
        { text: t.pricing.features.dataExport, included: true },
        { text: t.pricing.features.scriptGen, included: false },
        { text: t.pricing.features.prohibited, included: false },
      ],
      cta: t.pricing.cta,
      highlighted: false,
    },
    {
      name: "Standard",
      period: `${t.pricing.days} · 2,000 ${t.pricing.credits}`,
      price: "$16.99",
      originalPrice: "$19.99",
      badge: t.pricing.bestValue,
      features: [
        { text: `${t.pricing.features.analysis} (${t.pricing.analysisCount.standard})`, included: true },
        { text: t.pricing.features.download, included: true },
        { text: `1,000 ${t.pricing.features.storage}`, included: true },
        { text: t.pricing.features.dataExport, included: true },
        { text: t.pricing.features.scriptGen, included: true },
        { text: t.pricing.features.prohibited, included: true },
        { text: t.pricing.features.excelExport, included: true },
      ],
      cta: t.pricing.cta,
      highlighted: true,
    },
    {
      name: "Professional",
      period: `${t.pricing.days} · 8,000 ${t.pricing.credits}`,
      price: "$49.99",
      originalPrice: "$59.99",
      features: [
        { text: `${t.pricing.features.analysis} (${t.pricing.analysisCount.professional})`, included: true },
        { text: t.pricing.features.download, included: true },
        { text: `10,000 ${t.pricing.features.storage}`, included: true },
        { text: t.pricing.features.dataExport, included: true },
        { text: t.pricing.features.scriptGen, included: true },
        { text: t.pricing.features.prohibited, included: true },
        { text: t.pricing.features.scriptShare, included: true },
      ],
      cta: t.pricing.cta,
      highlighted: false,
    },
  ];

  return (
    <section aria-label="Pricing plans" className="py-24">
      <div className="container mx-auto px-6 lg:px-20">
        <div ref={headerReveal.ref} className={`mx-auto mb-16 max-w-3xl text-center ${headerReveal.className}`}>
          <h2 className="text-4xl font-semibold tracking-tight lg:text-5xl">{t.pricing.title}</h2>
          <p className="mt-4 text-lg leading-8 text-muted-foreground">
            {t.pricing.subtitle || "Start free — analyze 3 videos, no card required. When you're ready to turn winning content into a repeatable script system, Standard pays for itself with one strong week."}
          </p>
        </div>

        {/* grid-cols-1 → md:grid-cols-2 → lg:grid-cols-3 for tablet transition */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
          {plans.map((plan, i) => {
            const reveal = cardReveals[i];
            return (
              <Card
                key={plan.name}
                ref={reveal.ref}
                className={`relative flex flex-col rounded-[2rem] border p-8 shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl ${
                  plan.highlighted
                    ? "border-primary/40 bg-gradient-to-b from-primary/5 to-card shadow-md ring-1 ring-primary/20 md:col-span-2 lg:col-span-1"
                    : "border-border/70 bg-card hover:border-primary/30"
                } ${reveal.className}`}
              >
                {plan.badge ? (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-4 py-1 text-primary-foreground">
                    {plan.badge}
                  </Badge>
                ) : null}

                <div className="text-center mb-6">
                  <h3 className="text-2xl font-semibold">{plan.name}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{plan.period}</p>
                  <div className="mt-4 flex items-baseline justify-center gap-2">
                    {plan.originalPrice ? (
                      <span className="text-lg text-muted-foreground line-through">{plan.originalPrice}</span>
                    ) : null}
                    <span className={`text-5xl font-semibold ${plan.highlighted ? "text-primary" : ""}`}>{plan.price}</span>
                  </div>
                </div>

                <ul className="mb-8 flex-grow space-y-3" role="list">
                  {plan.features.map((feature) => (
                    <li key={feature.text} className="flex items-center gap-3">
                      {feature.included ? (
                        <Check className="h-5 w-5 flex-shrink-0 text-primary" />
                      ) : (
                        <X className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
                      )}
                      <span className={feature.included ? "text-foreground" : "text-muted-foreground"}>{feature.text}</span>
                    </li>
                  ))}
                </ul>

                <Button className="btn-shine btn-press w-full rounded-full" variant={plan.highlighted ? "default" : "outline"} size="lg" asChild>
                  <LocalizedLink to="/tools">
                    {plan.cta}
                  </LocalizedLink>
                </Button>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};
