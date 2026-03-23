import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, X } from "lucide-react";
import { Link } from "react-router-dom";

const plans = [
  {
    name: "Free",
    period: "60 credits",
    price: "$0",
    features: [
      { text: "AI video analysis (3 analyses)", included: true },
      { text: "Video & music download", included: true },
      { text: "100 asset storage", included: true },
      { text: "Basic data export", included: true },
      { text: "AI script generation", included: false },
      { text: "Compliance / banned word check", included: false },
    ],
    cta: "Get started",
    highlighted: false,
  },
  {
    name: "Standard",
    period: "30 days · 2,000 credits",
    price: "$16.99",
    originalPrice: "$19.99",
    badge: "Best value",
    features: [
      { text: "AI video analysis (100 analyses / month)", included: true },
      { text: "Video & music download", included: true },
      { text: "1,000 asset storage", included: true },
      { text: "Advanced export", included: true },
      { text: "AI script generation", included: true },
      { text: "Compliance / banned word check", included: true },
      { text: "Excel export", included: true },
    ],
    cta: "Choose Standard",
    highlighted: true,
  },
  {
    name: "Professional",
    period: "30 days · 8,000 credits",
    price: "$49.99",
    originalPrice: "$59.99",
    features: [
      { text: "AI video analysis (400 analyses / month)", included: true },
      { text: "Video & music download", included: true },
      { text: "10,000 asset storage", included: true },
      { text: "Advanced export", included: true },
      { text: "AI script generation", included: true },
      { text: "Compliance / banned word check", included: true },
      { text: "Script sharing", included: true },
    ],
    cta: "Choose Professional",
    highlighted: false,
  },
];

export const Pricing = () => {
  return (
    <section className="py-24">
      <div className="container mx-auto px-6 lg:px-20">
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <h2 className="text-4xl font-semibold tracking-tight lg:text-5xl">Simple pricing for creators and operator teams</h2>
          <p className="mt-4 text-lg leading-8 text-muted-foreground">
            Start free, then scale into deeper analysis, stronger scripting, and better workflow coverage when the volume is there.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3 max-w-6xl mx-auto">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className="relative flex flex-col rounded-[2rem] border border-border/70 p-8 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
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
                  <span className="text-5xl font-semibold">{plan.price}</span>
                </div>
              </div>

              <ul className="mb-8 flex-grow space-y-3">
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

              <Button className="w-full rounded-full" variant={plan.highlighted ? "default" : "outline"} size="lg" asChild>
                <a
                  href="https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {plan.cta}
                </a>
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
