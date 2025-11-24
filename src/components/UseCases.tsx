import { Card } from "@/components/ui/card";
import { Star } from "lucide-react";

const testimonials = [
  {
    name: "Alex",
    role: "跨境 3C 数码卖家",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=faces",
    quote: "\"以前人工拆解一条竞品视频至少要 2 小时，团队经常憋半天写不出文案。现在用 Creatop，几分钟就能分析透爆款逻辑并仿写。脚本产出效率翻了10倍，做矩阵号再也不缺内容了。\"",
    tags: ["脚本产出快 10 倍", "运营成本降低 80%"],
  },
  {
    name: "Sarah",
    role: "美区美妆带货达人",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=faces",
    quote: "\"以前拍视频全凭感觉，播放量经常卡在几百，更别提带货了。Creatop 帮我找到了爆款的'黄金前3秒'和成交套路。我照着生成的框架拍了一条，不仅流量破了新高，单条视频佣金还超过了 $3,000！\"",
    tags: ["单条佣金 $3,000+", "流量突破瓶颈"],
  },
];

export const UseCases = () => {
  return (
    <section className="py-24 bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-6 lg:px-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold mb-4">
            听听他们怎么评价 Creatop
          </h2>
          <p className="text-xl text-muted-foreground">
            无论是品牌卖家还是个人达人，都在这里找到了增长答案
          </p>
        </div>
        
        <div className="grid lg:grid-cols-2 gap-6 max-w-6xl mx-auto">
          {testimonials.map((testimonial, index) => (
            <Card 
              key={index}
              className="p-8 bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all"
            >
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <img 
                    src={testimonial.avatar}
                    alt={testimonial.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                  <div>
                    <h3 className="text-xl font-bold">{testimonial.name}</h3>
                    <p className="text-muted-foreground text-sm">{testimonial.role}</p>
                  </div>
                </div>
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
              </div>
              
              <p className="text-base leading-relaxed mb-6 text-foreground/90">
                {testimonial.quote}
              </p>
              
              <div className="flex flex-wrap gap-3">
                {testimonial.tags.map((tag, idx) => (
                  <span 
                    key={idx}
                    className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
