import { Card } from "@/components/ui/card";
import { Lightbulb, Target, TrendingUp } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useScrollReveal, useStaggerReveal } from "@/hooks/useScrollReveal";

const icons = [Lightbulb, Target, TrendingUp];

function PainPointCard({ point, index }: { point: { title: string; description: string }; index: number }) {
  const Icon = icons[index];
  const sr = useStaggerReveal(index, 120, { threshold: 0.15 });

  return (
    <div ref={sr.ref} className={sr.className}>
      <Card
        className="p-8 text-center hover-lift hover:shadow-lg transition-all bg-card border-0 flex flex-col h-full"
      >
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
            <Icon className="w-10 h-10 text-primary" />
          </div>
        </div>
        <h3 className="text-2xl font-bold mb-4">{point.title}</h3>
        <p className="text-muted-foreground leading-relaxed flex-grow">
          {point.description}
        </p>
      </Card>
    </div>
  );
}

export const PainPoints = () => {
  const { t } = useLanguage();
  const headerReveal = useScrollReveal({ threshold: 0.2 });

  return (
    <section className="py-24 bg-muted/30" aria-label="Pain points">
      <div className="container mx-auto px-6 lg:px-20">
        <div ref={headerReveal.ref} className={headerReveal.className}>
          <h2 className="text-4xl lg:text-5xl font-bold text-center mb-16">
            {t.painPoints.title}
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {t.painPoints.items.map((point, index) => (
            <PainPointCard key={index} point={point} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};
