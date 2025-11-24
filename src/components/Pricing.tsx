import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, X } from "lucide-react";

const plans = [
  {
    name: "Free",
    period: "60 积分",
    price: "$0",
    description: "",
    features: [
      { text: "智能视频分析 (3次/月)", included: true },
      { text: "视频与音乐下载", included: true },
      { text: "100个素材库存储额度", included: true },
      { text: "数据查看与导出", included: true },
      { text: "AI脚本生成", included: false },
      { text: "违禁词检测", included: false },
    ],
    cta: "立即使用",
    highlighted: false,
  },
  {
    name: "Standard",
    period: "30天 | 3000 积分",
    price: "$16.99",
    originalPrice: "$19.99",
    badge: "性价比最高",
    description: "解锁全部核心功能，性价比最高",
    note: "适合：个人创作者、小型工作室",
    features: [
      { text: "智能视频分析 (100次/月)", included: true },
      { text: "视频与音乐下载", included: true },
      { text: "1000个素材库存储额度", included: true },
      { text: "数据查看与导出", included: true },
      { text: "AI脚本生成", included: true },
      { text: "违禁词检测", included: true },
      { text: "Excel数据导出", included: true },
    ],
    cta: "立即使用",
    highlighted: true,
  },
  {
    name: "Professional",
    period: "30天 | 12000 积分",
    price: "$49.99",
    originalPrice: "$59.99",
    description: "",
    note: "适合：MCN机构、专业团队",
    features: [
      { text: "智能视频分析 (400次/月)", included: true },
      { text: "视频与音乐下载", included: true },
      { text: "10000个素材库存储额度", included: true },
      { text: "数据查看与导出", included: true },
      { text: "AI脚本生成", included: true },
      { text: "违禁词检测", included: true },
      { text: "脚本分享功能", included: true },
    ],
    cta: "立即使用",
    highlighted: false,
  },
];

export const Pricing = () => {
  return (
    <section className="py-24">
      <div className="container mx-auto px-6 lg:px-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold mb-4">
            选择适合你的计划
          </h2>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <Card 
              key={index}
              className={`p-8 relative transition-all hover:shadow-xl hover:border-primary/50 ${
                plan.highlighted 
                  ? "border-primary border-2 shadow-xl md:-mt-4 md:mb-4" 
                  : "border-border hover:border-primary"
              }`}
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
              
              <ul className="space-y-3 mb-8">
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
              >
                {plan.cta}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
