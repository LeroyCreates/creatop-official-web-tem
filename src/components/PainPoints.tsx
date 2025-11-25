import { Card } from "@/components/ui/card";
import { Lightbulb, Target, TrendingUp } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const icons = [Lightbulb, Target, TrendingUp];

export const PainPoints = () => {
  const { t } = useLanguage();
  
  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-6 lg:px-20">
        <h2 className="text-4xl lg:text-5xl font-bold text-center mb-16">
          {t.painPoints.title}
        </h2>
        
        <div className="grid md:grid-cols-3 gap-8">
          {t.painPoints.items.map((point, index) => {
            const Icon = icons[index];
            return (
              <Card 
                key={index}
                className="p-8 text-center hover-lift hover:shadow-lg transition-all bg-card border-0 flex flex-col"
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
            );
          })}
        </div>
      </div>
    </section>
  );
};
