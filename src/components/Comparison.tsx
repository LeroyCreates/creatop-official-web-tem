import { Card } from "@/components/ui/card";
import { Zap, Layers, Gem } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const icons = [Zap, Layers, Gem];

export const Comparison = () => {
  const { t } = useLanguage();
  
  return (
    <section className="py-24 bg-muted/20">
      <div className="container mx-auto px-6 lg:px-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold mb-4">
            {t.comparison.title}
          </h2>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {t.comparison.items.map((item, index) => {
            const Icon = icons[index];
            return (
              <Card 
                key={index}
                className="p-8 bg-card hover:shadow-lg transition-all border-border hover:border-primary/50 group"
              >
                <div className="flex flex-col items-center text-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <Icon className="w-8 h-8 text-primary" />
                  </div>
                  <p className="text-lg leading-relaxed text-foreground/90">
                    {item}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};
