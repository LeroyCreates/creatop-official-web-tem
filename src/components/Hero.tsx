import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import heroPluginDemo from "@/assets/hero-plugin-demo.png";

export const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div className="absolute top-20 right-10 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[80px] pointer-events-none" />
      
      <div className="container mx-auto px-6 lg:px-20 py-20">
        <div className="grid lg:grid-cols-[1.2fr,1fr] gap-12 items-center">
          {/* Left: Content */}
          <div className="animate-fade-in space-y-8">
            <h1 className="text-5xl lg:text-7xl font-bold leading-tight">
              让爆款从这里开始
            </h1>
            
            <div className="space-y-4">
              <p className="text-xl lg:text-2xl text-muted-foreground">
                拆解爆款内容逻辑，一键生成高转化脚本，多维检测违禁词，生产能卖货的好内容
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="text-lg px-8 py-6 shadow-lg hover:shadow-xl transition-all">
                <Download className="mr-2 h-5 w-5" />
                免费安装插件
              </Button>
            </div>
            
            <div className="space-y-3 pt-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center">
                  <span className="text-success text-xs">✓</span>
                </div>
                <span>已为卖家生成 5,000+ 条高转化带货脚本</span>
              </div>
            </div>
          </div>
          
          {/* Right: Plugin Demo */}
          <div className="relative animate-slide-in-right">
            <div className="relative rounded-xl overflow-hidden shadow-2xl border border-border/50">
              <img 
                src={heroPluginDemo} 
                alt="插件界面示意" 
                className="w-full h-auto"
                style={{
                  filter: 'blur(0px)',
                }}
              />
              {/* Blur overlay for text areas */}
              <div className="absolute inset-0 pointer-events-none">
                {/* Right side text panel blur */}
                <div className="absolute top-[15%] right-0 w-[45%] h-[70%] backdrop-blur-md bg-background/10" />
                {/* Left side video info blur */}
                <div className="absolute top-[60%] left-0 w-[50%] h-[35%] backdrop-blur-sm bg-background/5" />
              </div>
              {/* Watermark */}
              <div className="absolute bottom-4 right-4 px-3 py-1.5 bg-black/60 backdrop-blur-sm text-white text-xs rounded-md border border-white/20">
                界面示意图
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
