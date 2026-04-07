import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { useState, useEffect } from "react";
import type { CarouselApi } from "@/components/ui/carousel";

const scriptTypes = [
  {
    emoji: "🎣",
    name: "3秒钩子型",
    description: "前3秒制造悬念或提问，让观众停不下来",
    tags: ["开场技巧", "节奏控制", "叙事张力"],
    scenes: [
      {
        images: ["/placeholder.svg"],
        sceneDescription: "夜晚的车库场景，一名年轻男子戴着黑色手套出现，背景文字：最危险的蓝领冬季生活小窍门",
        script: "If you're working outside in the cold this winter and you don't want your hands to freeze off while you're working, these gloves might be for you",
        techniques: "开头钩子：视频开场直接以目标用户（蓝领工人）的痛点——冬季工作保暖问题——作为切入点，并暗示有解决方案，能迅速抓住相关观众的注意力"
      },
      {
        images: ["/placeholder.svg"],
        sceneDescription: "男子将镜头拉近，展示手套，并用双手做出提着的动作，强调手套的保护性",
        script: "Because not only are they waterproof, but they're also thermal heated and double insulated",
        techniques: "提出解决方案：紧接着痛点，立刻给出解决方案——这些手套，并快速列出核心卖点：防水、保暖、加厚，直接回应了前面提出的防冻需求"
      },
      {
        images: ["/placeholder.svg", "/placeholder.svg", "/placeholder.svg"],
        sceneDescription: "男子拿出手机，戴着手套轻松滑动屏幕，双手合十用力摩擦，展示拉链开合，展示内部的绒毛材质",
        script: "Got touchscreen fingertips so you can use your phone while wearing. Super grippy so you won't drop your tools. Zipper mechanism that compresses the gloves to your hand. And they're also nice and warm and fuzzy on the inside",
        techniques: "逐集展示附加值：这一部分通过连续提示多个实用和舒适性的功能，全方位证明产品的价值性能（防滑）、设计精细（拉链与内衬），从基础功能到延伸价值都一一交代——这种全面逐步披露法能有效提升产品吸引力"
      },
      {
        images: ["/placeholder.svg"],
        sceneDescription: "男子恢复正常的说话姿势，先提出一个较高的价格，背景展示TikTok商店的优惠价",
        script: "Problem is that normally a pair of gloves of this quality would cost 40 or 50 bucks. Right here on the TikTok shop, these are actually only around $10 right now with free shipping.",
        techniques: "建立价值锚点，刺激价格惊喜：通过先提出一个较高的市场价格（40-50美元）作为物价所值锚点，从而使得实际的促销价（约10美元还包邮）显得极其划算，形成鲜明的物超所值感。这种对比定价法能有效刺激购买欲望"
      }
    ]
  },
  {
    emoji: "💔",
    name: "痛点刺激型",
    description: "先戳痛点，再给方案。场景化演绎+情绪共鸣",
    tags: ["情感表达", "共鸣塑造", "结构设计"],
    scenes: [
      {
        images: ["/placeholder.svg"],
        sceneDescription: "办公室场景，职员面对电脑愁眉苦脸",
        script: "每天加班到深夜，效率还是跟不上？",
        techniques: "痛点共鸣：用真实场景直击痛处，引发目标用户的情感共鸣，描述不解决的严重后果"
      },
      {
        images: ["/placeholder.svg"],
        sceneDescription: "展示使用工具后的轻松工作状态",
        script: "我也曾这样，直到发现了这个方法",
        techniques: "建立信任：通过'我也曾这样'建立共鸣，展示解决方案的实际效果"
      },
      {
        images: ["/placeholder.svg"],
        sceneDescription: "对比数据展示，工作效率提升明显",
        script: "现在每天6点准时下班，工作效率提升300%",
        techniques: "效果验证：用具体数据证明效果，增强说服力"
      }
    ]
  },
  {
    emoji: "🌱",
    name: "场景展示型",
    description: "展示使用场景和效果，激发我也想要欲望",
    tags: ["场景塑造", "细节呈现", "视觉叙事"],
    scenes: [
      {
        images: ["/placeholder.svg"],
        sceneDescription: "产品在真实生活场景中的使用画面",
        script: "想象一下，你也能拥有这样的生活",
        techniques: "场景代入：展示真实使用场景，让用户产生代入感和购买欲望"
      },
      {
        images: ["/placeholder.svg", "/placeholder.svg"],
        sceneDescription: "多角度展示产品细节和功能",
        script: "看看这些贴心的设计细节",
        techniques: "细节展示：通过多角度展示产品的独特功能和设计"
      },
      {
        images: ["/placeholder.svg"],
        sceneDescription: "使用前后对比效果",
        script: "使用前 vs 使用后，差别一目了然",
        techniques: "效果对比：视觉化展示使用前后的明显变化"
      }
    ]
  }
];

export const ScriptLibrary = () => {
  const { t } = useLanguage();
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) return;
    setCurrent(api.selectedScrollSnap());
    api.on("select", () => setCurrent(api.selectedScrollSnap()));
  }, [api]);

  return (
    <section className="py-16 bg-gradient-to-b from-background to-muted/20">
      <div className="container px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 text-foreground">
            {t.scriptLibrary.title}
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            {t.scriptLibrary.subtitle}
          </p>
        </div>

        <div className="relative max-w-7xl mx-auto mb-8">
          <Carousel setApi={setApi} opts={{ align: "start", loop: true }}>
            <CarouselContent>
              {scriptTypes.map((scriptType, index) => (
                <CarouselItem key={index}>
                  <Card className="overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all shadow-xl">
                    <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-6 border-b border-border">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="text-5xl">{scriptType.emoji}</div>
                          <div>
                            <h3 className="text-2xl font-bold text-foreground mb-1">{scriptType.name}</h3>
                            <p className="text-muted-foreground">{scriptType.description}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {scriptType.tags.map((tag, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{tag}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 bg-muted/50 border-b border-border">
                      <div className="col-span-3 p-4 font-semibold text-sm border-r border-border">{t.scriptLibrary.colVideo}</div>
                      <div className="col-span-3 p-4 font-semibold text-sm border-r border-border">{t.scriptLibrary.colScene}</div>
                      <div className="col-span-3 p-4 font-semibold text-sm border-r border-border">{t.scriptLibrary.colScript}</div>
                      <div className="col-span-3 p-4 font-semibold text-sm">{t.scriptLibrary.colTechnique}</div>
                    </div>

                    <div className="max-h-[600px] overflow-y-auto">
                      {scriptType.scenes.map((scene, sceneIndex) => (
                        <div key={sceneIndex} className="grid grid-cols-12 border-b border-border last:border-b-0 hover:bg-muted/30 transition-colors">
                          <div className="col-span-3 p-4 border-r border-border">
                            <div className={`grid gap-2 ${scene.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                              {scene.images.map((img, imgIndex) => (
                                <div key={imgIndex} className="aspect-video bg-muted rounded-lg overflow-hidden border border-border">
                                  <img src={img} alt={`${t.scriptLibrary.sceneLabel} ${sceneIndex + 1}`} className="w-full h-full object-cover" />
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="col-span-3 p-4 border-r border-border">
                            <p className="text-sm text-foreground leading-relaxed">{scene.sceneDescription}</p>
                          </div>
                          <div className="col-span-3 p-4 border-r border-border">
                            <p className="text-sm text-muted-foreground italic leading-relaxed">{scene.script}</p>
                          </div>
                          <div className="col-span-3 p-4">
                            <div className="text-sm text-foreground leading-relaxed whitespace-pre-line">{scene.techniques}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="-left-12" />
            <CarouselNext className="-right-12" />
          </Carousel>
        </div>

        <div className="flex justify-center gap-2 mb-8">
          {scriptTypes.map((_, index) => (
            <button
              key={index}
              className={`h-2 rounded-full transition-all ${current === index ? "w-8 bg-primary" : "w-2 bg-muted-foreground/30"}`}
              onClick={() => api?.scrollTo(index)}
            />
          ))}
        </div>

        <div className="text-center">
          <Button size="lg" className="shadow-lg">{t.scriptLibrary.exploreMore}</Button>
        </div>
      </div>
    </section>
  );
};
