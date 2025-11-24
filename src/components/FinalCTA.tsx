import { Button } from "@/components/ui/button";
import { Download, Star, Users } from "lucide-react";

export const FinalCTA = () => {
  return (
    <section className="relative py-32 overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 gradient-primary" />
      
      {/* Content */}
      <div className="relative container mx-auto px-6 lg:px-20 text-center">
        <h2 className="text-4xl lg:text-6xl font-bold text-white mb-8">
          准备好打造下一个爆款了吗？
        </h2>
        
        <Button 
          size="lg" 
          className="bg-white text-primary hover:bg-white/90 text-xl px-12 py-8 shadow-2xl hover-lift"
        >
          <Download className="mr-3 h-6 w-6" />
          <div className="font-bold">立即免费安装插件</div>
        </Button>
        
        <div className="mt-12 text-white/90 text-lg">
          <span>✓ 已为卖家生成 50,00+ 条高转化带货脚本</span>
        </div>
      </div>
    </section>
  );
};
