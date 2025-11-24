import { Card } from "@/components/ui/card";
import { Lightbulb, Target, TrendingUp } from "lucide-react";

const painPoints = [
  {
    icon: Lightbulb,
    title: "缺乏灵感？",
    description: "刷几小时视频也找不到灵感，看着竞品爆单，自己连开头第一句话都憋不出来。",
  },
  {
    icon: Target,
    title: "靠运气做爆款？",
    description: "不懂爆款背后的逻辑，盲目模仿效果差。流量忽高忽低，始终找不到稳定出单的方法。",
  },
  {
    icon: TrendingUp,
    title: "有流量无转化？",
    description: "视频拍得很美却不出单？因为不懂用户的购买心理和成交逻辑，白白浪费了拍摄成本和流量。",
  },
];

export const PainPoints = () => {
  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-6 lg:px-20">
        <h2 className="text-4xl lg:text-5xl font-bold text-center mb-16">
          做 TikTok 带货，你是否也陷入了这些死循环？
        </h2>
        
        <div className="grid md:grid-cols-3 gap-8">
          {painPoints.map((point, index) => (
            <Card 
              key={index}
              className="p-8 text-center hover-lift hover:shadow-lg transition-all bg-card border-0 flex flex-col"
            >
              <div className="flex justify-center mb-6">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                  <point.icon className="w-10 h-10 text-primary" />
                </div>
              </div>
              <h3 className="text-2xl font-bold mb-4">{point.title}</h3>
              <p className="text-muted-foreground leading-relaxed flex-grow">
                {point.description}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
