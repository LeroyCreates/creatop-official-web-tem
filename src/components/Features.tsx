import { BarChart3, FileText, FolderOpen, Check, Play, FileCode, Plus, User } from "lucide-react";
import featureAnalysis from "@/assets/feature-analysis.png";
import featureScript from "@/assets/feature-script.png";
import featureLibrary from "@/assets/feature-library.png";
import { useLanguage } from "@/contexts/LanguageContext";


const ScanDemo = () => (
  <div className="relative group perspective-1000">
    <div className="absolute inset-0 bg-primary/10 rounded-3xl rotate-3 transition group-hover:rotate-6 blur-sm opacity-50"></div>
    
    <div className="relative bg-white p-4 rounded-3xl shadow-2xl border border-border hover-tilt-card transform-style-3d">
      <div className="bg-slate-900 rounded-xl aspect-[16/9] relative overflow-hidden flex p-4 border border-slate-800 layer-1">
        {/* 左侧：视频扫描区 */}
        <div className="w-2/3 h-full bg-slate-800 rounded-lg relative overflow-hidden border border-slate-700">
          <div className="absolute inset-0 flex items-center justify-center opacity-20">
            <User className="w-16 h-16 text-slate-500" />
          </div>
          {/* 扫描线动画 */}
          <div className="absolute left-0 right-0 h-0.5 bg-primary shadow-[0_0_15px_rgba(139,92,246,0.8)] z-10 animate-scan"></div>
          {/* 浮动标签 */}
          <div className="absolute top-4 left-4 px-2 py-1 bg-green-500/20 border border-green-500/50 rounded text-[10px] text-green-400 backdrop-blur animate-pulse-glow">
            Detecting Hook...
          </div>
        </div>
        
        {/* 右侧：数据波形 */}
        <div className="w-1/3 h-full ml-3 flex flex-col gap-2">
          <div className="flex-1 bg-slate-800 rounded border border-slate-700 p-2 flex items-end justify-between gap-0.5">
            <div className="w-1 bg-primary h-4 animate-pulse"></div>
            <div className="w-1 bg-primary h-8 animate-pulse" style={{ animationDelay: '75ms' }}></div>
            <div className="w-1 bg-primary h-6 animate-pulse" style={{ animationDelay: '150ms' }}></div>
            <div className="w-1 bg-primary-glow h-10 animate-pulse" style={{ animationDelay: '100ms' }}></div>
            <div className="w-1 bg-primary h-5 animate-pulse" style={{ animationDelay: '200ms' }}></div>
          </div>
          <div className="h-1/3 bg-slate-800/50 rounded border border-slate-700/50"></div>
        </div>
      </div>
      
      {/* 悬浮结果卡片 */}
      <div className="absolute -bottom-4 -right-4 bg-white p-4 rounded-xl shadow-lg border border-border layer-3 flex items-center gap-3">
        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600">
          <Check className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs text-muted-foreground font-bold">ANALYSIS DONE</div>
          <div className="text-sm font-bold text-foreground">Hook Score: 9.8</div>
        </div>
      </div>
    </div>
  </div>
);

const ScriptDemo = () => (
  <div className="relative group perspective-1000">
    <div className="absolute inset-0 bg-accent/10 rounded-3xl -rotate-3 transition group-hover:-rotate-6 opacity-50"></div>
    
    <div className="relative bg-slate-900 p-6 rounded-3xl shadow-2xl border border-slate-800 hover-tilt-card transform-style-3d">
      {/* 编辑器顶部 */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-4 mb-4 layer-1">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-700"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-slate-700"></div>
        </div>
        <div className="ml-2 px-3 py-1 bg-slate-800 rounded text-[10px] text-slate-400 font-mono flex items-center gap-2">
          <FileCode className="w-3 h-3" /> script_v1.txt
        </div>
      </div>

      {/* 代码内容 */}
      <div className="font-mono text-sm text-slate-300 space-y-5 layer-1">
        <div className="flex gap-3">
          <span className="text-slate-600 select-none">01</span>
          <p><span className="text-accent">{"[Scene 1]"}</span> Close up shot.</p>
        </div>
        <div className="flex gap-3">
          <span className="text-slate-600 select-none">02</span>
          <p><span className="text-blue-400">{"[Voice]"}</span> "Tired of messy cables?"<span className="animate-cursor w-2 h-4 bg-white inline-block align-middle ml-1"></span></p>
        </div>
        
        {/* 弹出的高亮卡片 */}
        <div className="relative mt-4 layer-3 group-hover:translate-z-12 transition-transform duration-500">
          <div className="absolute -inset-1 bg-gradient-to-r from-accent to-primary rounded opacity-20 blur group-hover:opacity-40 transition"></div>
          <div className="relative p-4 bg-slate-800 rounded border-l-4 border-accent shadow-2xl">
            <div className="text-[10px] text-accent font-bold mb-1 uppercase">Golden Pattern</div>
            <p className="text-white italic">"This 3-in-1 charger is the game changer you need!"</p>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const LibraryDemo = () => (
  <div className="relative group perspective-1000">
    <div className="absolute inset-0 bg-blue-100 rounded-3xl rotate-3 transition group-hover:rotate-6 opacity-50"></div>
    
    <div className="relative bg-white p-5 rounded-3xl shadow-2xl border border-border hover-tilt-card transform-style-3d">
      {/* 工具栏 */}
      <div className="flex items-center justify-between mb-4 layer-1 border-b border-border pb-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          <FolderOpen className="w-4 h-4" />
          <span className="text-xs font-bold">My Assets / 3C Digital</span>
        </div>
        <div className="w-1 h-4 bg-muted-foreground rounded"></div>
      </div>

      {/* 瀑布流网格 */}
      <div className="grid grid-cols-2 gap-3 layer-1">
        {/* 卡片 1: 视频 */}
        <div className="bg-muted rounded-xl p-2 border border-border relative group/card hover:shadow-lg hover:-translate-y-1 transition duration-300">
          <div className="aspect-[4/3] bg-slate-200 rounded-lg mb-2 relative overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
              <Play className="w-8 h-8 text-white drop-shadow-md" />
            </div>
          </div>
          <div className="h-2 w-2/3 bg-slate-200 rounded mb-1"></div>
          <div className="text-[10px] text-muted-foreground">MP4 • 12MB</div>
        </div>
        
        {/* 卡片 2: 脚本文件 */}
        <div className="bg-white rounded-xl p-3 border border-border relative shadow-sm layer-2 hover:shadow-lg transition duration-300">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded bg-blue-50 text-blue-500 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="h-2 w-full bg-muted rounded mb-1"></div>
              <div className="h-2 w-1/2 bg-muted rounded"></div>
            </div>
          </div>
          <div className="h-16 bg-muted rounded border border-dashed border-border flex items-center justify-center text-[10px] text-muted-foreground">
            Script Preview
          </div>
        </div>
        
        {/* 卡片 3: 添加按钮 */}
        <div className="col-span-2 bg-primary/5 rounded-xl p-3 border-2 border-dashed border-primary/20 flex items-center justify-center gap-2 cursor-pointer hover:bg-primary/10 transition group/add">
          <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center group-hover/add:scale-110 transition">
            <Plus className="w-3 h-3" />
          </div>
          <span className="text-xs font-bold text-primary">Import New Asset</span>
        </div>
      </div>
    </div>
  </div>
);

export const Features = () => {
  const { t } = useLanguage();
  
  const features = [
    {
      icon: BarChart3,
      title: t.features.items[0].title,
      subtitle: "",
      points: t.features.items[0].points,
      image: featureAnalysis,
      imageAlt: "Creatop AI analyzing TikTok viral video structure and Golden 3 Seconds hook pattern",
      reverse: false,
      demoType: "scan" as const,
    },
    {
      icon: FileText,
      title: t.features.items[1].title,
      subtitle: "",
      points: t.features.items[1].points,
      image: featureScript,
      imageAlt: "Creatop AI script generator creating high-converting TikTok Shop selling script",
      reverse: true,
      demoType: "script" as const,
    },
    {
      icon: FolderOpen,
      title: t.features.items[2].title,
      subtitle: "",
      points: t.features.items[2].points,
      image: featureLibrary,
      imageAlt: "Creatop creative asset library organizing TikTok viral video templates and scripts",
      reverse: false,
      demoType: "library" as const,
    },
  ];
  
  return (
    <section className="py-24">
      <div className="container mx-auto px-6 lg:px-20">
        <div className="text-center mb-20">
          <h2 className="text-4xl lg:text-5xl font-bold mb-4">
            {t.features.title}
          </h2>
          <p className="text-xl text-muted-foreground">
            {t.features.subtitle}
          </p>
        </div>
        
        <div className="space-y-32">
          {features.map((feature, index) => (
            <div 
              key={index}
              className={`grid lg:grid-cols-2 gap-12 items-center ${
                feature.reverse ? "lg:grid-flow-dense" : ""
              }`}
            >
              {/* Demo */}
              <div className={feature.reverse ? "lg:col-start-2" : ""}>
                {feature.demoType === "scan" && <ScanDemo />}
                {feature.demoType === "script" && <ScriptDemo />}
                {feature.demoType === "library" && <LibraryDemo />}
              </div>
              
              {/* Content */}
              <div className={`space-y-6 ${feature.reverse ? "lg:col-start-1 lg:row-start-1" : ""}`}>
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center animate-fade-in group hover:bg-primary/20 transition-colors duration-300">
                  <feature.icon className="w-8 h-8 text-primary group-hover:scale-110 transition-transform duration-300" />
                </div>
                
                <div>
                  <h3 className="text-4xl font-bold mb-3">{feature.title}</h3>
                  {feature.subtitle && (
                    <p className="text-xl text-muted-foreground">{feature.subtitle}</p>
                  )}
                </div>
                
                <ul className="space-y-4">
                  {feature.points.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-primary-foreground text-xs">✓</span>
                      </div>
                      <span className="text-lg">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
