import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, X } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";


export const Pricing = () => {
  const { t } = useLanguage();
  
  const plans = [
    {
      name: "Free",
      period: "60 " + t.pricing.credits,
      price: "$0",
      description: "",
      features: [
        { text: t.pricing.features.analysis + " (" + t.pricing.analysisCount.free + ")", included: true },
        { text: t.pricing.features.download, included: true },
        { text: "100 " + t.pricing.features.storage, included: true },
        { text: t.pricing.features.dataExport, included: true },
        { text: t.pricing.features.scriptGen, included: false },
        { text: t.pricing.features.prohibited, included: false },
      ],
      cta: t.pricing.cta,
      highlighted: false,
    },
    {
      name: "Standard",
      period: t.pricing.days + " | 2000 " + t.pricing.credits,
      price: "$16.99",
      originalPrice: "$19.99",
      badge: t.pricing.bestValue,
      description: "",
      note: "",
      features: [
        { text: t.pricing.features.analysis + " (" + t.pricing.analysisCount.standard + ")", included: true },
        { text: t.pricing.features.download, included: true },
        { text: "1000 " + t.pricing.features.storage, included: true },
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
      period: t.pricing.days + " | 8000 " + t.pricing.credits,
      price: "$49.99",
      originalPrice: "$59.99",
      description: "",
      note: "",
      features: [
        { text: t.pricing.features.analysis + " (" + t.pricing.analysisCount.professional + ")", included: true },
        { text: t.pricing.features.download, included: true },
        { text: "10000 " + t.pricing.features.storage, included: true },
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
    <section className="py-24">
      <div className="container mx-auto px-6 lg:px-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold mb-4">
            {t.pricing.title}
          </h2>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <Card 
              key={index}
              className="p-8 relative transition-all hover:shadow-xl hover:border-primary/50 border-border hover:border-primary flex flex-col"
            >
              {plan.badge && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gradient-primary">
                  {plan.badge}
                </Badge>
              )}
              
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                <p className="text-sm text-muted-foreground mb-2">{plan.period}</p>
                <div className="flex items-baseline justify-center gap-2 mb-2">
                  {plan.originalPrice && (
                    <span className="text-lg text-muted-foreground line-through">{plan.originalPrice}</span>
                  )}
                  <span className="text-5xl font-bold">{plan.price}</span>
                </div>
                {plan.description && (
                  <p className="text-sm text-primary font-medium mb-2">{plan.description}</p>
                )}
                {plan.note && (
                  <p className="text-xs text-muted-foreground">{plan.note}</p>
                )}
              </div>
              
              <ul className="space-y-3 mb-8 flex-grow">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    {feature.included ? (
                      <Check className="w-5 h-5 text-success flex-shrink-0" />
                    ) : (
                      <X className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    )}
                    <span className={feature.included ? "" : "text-muted-foreground"}>
                      {feature.text}
                    </span>
                  </li>
                ))}
              </ul>
              
              <Button 
                className="w-full"
                variant={plan.highlighted ? "default" : "outline"}
                size="lg"
                asChild
              >
                <a href="https://chromewebstore.google.com/detail/creatop-smart-video-analy/delhbcobkiagflejjaipegpoeoghpelj" target="_blank" rel="noopener noreferrer">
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
