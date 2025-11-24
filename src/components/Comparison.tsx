import { Card } from "@/components/ui/card";
import { Sparkles, TrendingUp, DollarSign } from "lucide-react";

const advantages = [
  {
    icon: Sparkles,
    title: "基于深度拆解的爆款逻辑，生成比通用 AI 更懂带货的高转化脚本。",
  },
  {
    icon: TrendingUp,
    title: "将爆款转化为清晰的脚本公式，为每一次创作提供成功的参考框架。",
  },
  {
    icon: DollarSign,
    title: "每月仅需几十美金，即可拥有 7x24 小时待命的资深编导。",
  },
];

export const Comparison = () => {
  return (
    <section className="py-24 bg-muted/20">
      <div className="container mx-auto px-6 lg:px-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold mb-4">
            为什么众多卖家、达人选择 Creatop？
          </h2>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {advantages.map((advantage, index) => {
            const Icon = advantage.icon;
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
                    {advantage.title}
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
