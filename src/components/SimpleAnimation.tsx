import { useEffect, useState } from "react";
import { Search, Sparkles, Shield } from "lucide-react";

const cards = [
  {
    icon: Search,
    title: "发现爆款视频",
    description: "一键分析播放量、互动数据",
    gradient: "from-primary/20 to-primary/5",
    iconColor: "text-primary",
  },
  {
    icon: Sparkles,
    title: "AI 生成脚本",
    description: "复用爆款框架，快速创作",
    gradient: "from-pink-500/20 to-pink-500/5",
    iconColor: "text-pink-500",
  },
  {
    icon: Shield,
    title: "智能合规检测",
    description: "自动识别并替换违禁词",
    gradient: "from-blue-500/20 to-blue-500/5",
    iconColor: "text-blue-500",
  },
];

export const SimpleAnimation = () => {
  const [currentCard, setCurrentCard] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentCard((prev) => (prev + 1) % cards.length);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const card = cards[currentCard];
  const Icon = card.icon;

  return (
    <div className="relative w-full h-[500px] flex items-center justify-center">
      <div
        key={currentCard}
        className={`animate-fade-in w-full max-w-md p-12 rounded-3xl bg-gradient-to-br ${card.gradient} border border-border/50 shadow-2xl`}
      >
        <div className="flex flex-col items-center text-center space-y-6">
          <div className={`${card.iconColor} p-6 rounded-2xl bg-background/50 backdrop-blur-sm`}>
            <Icon size={64} strokeWidth={1.5} />
          </div>
          <h3 className="text-3xl font-bold">{card.title}</h3>
          <p className="text-lg text-muted-foreground">{card.description}</p>
        </div>
      </div>
      
      {/* Progress dots */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2">
        {cards.map((_, index) => (
          <div
            key={index}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              index === currentCard ? "bg-primary w-8" : "bg-muted-foreground/30"
            }`}
          />
        ))}
      </div>
    </div>
  );
};
