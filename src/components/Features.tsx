import featureAnalysis from "@/assets/feature-analysis-new.jpg";
import featureScript from "@/assets/feature-script-new.jpg";
import featureCheck from "@/assets/feature-check-new.jpg";
import featureLibrary from "@/assets/feature-library-new.jpg";
import { BarChart3, FileText, ShieldCheck, FolderOpen } from "lucide-react";

const features = [
  {
    image: featureAnalysis,
    alt: "Creatop AI deep video analysis with scene breakdown and data insights",
    icon: BarChart3,
    title: "Deep Video Analysis",
    description: "Decode any viral video — hooks, structure, engagement — into replicable insights.",
    reverse: false,
  },
  {
    image: featureScript,
    alt: "Creatop AI script rewriter generating high-converting TikTok Shop scripts",
    icon: FileText,
    title: "AI Script Rewriter",
    description: "One click to turn trending content into product-ready scripts with optimized hooks and CTAs.",
    reverse: true,
  },
  {
    image: featureCheck,
    alt: "Creatop smart safety check detecting banned words and compliance issues",
    icon: ShieldCheck,
    title: "Smart Safety Check",
    description: "Auto-scan for banned words and policy violations before publishing. Stay safe, ship fast.",
    reverse: false,
  },
  {
    image: featureLibrary,
    alt: "Creatop personal creative asset library for organizing TikTok viral content",
    icon: FolderOpen,
    title: "Creative Asset Library",
    description: "Save and organize winning creatives into a searchable, team-ready vault.",
    reverse: true,
  },
];

export const Features = () => {
  return (
    <section className="py-24">
      <div className="container mx-auto px-6 lg:px-20">
        <div className="text-center mb-16">
          <div className="text-sm font-medium uppercase tracking-[0.2em] text-primary mb-4">Product</div>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            A Creative System For Conversion.
          </h2>
        </div>

        <div className="flex flex-col gap-24 max-w-5xl mx-auto">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className={`flex flex-col gap-10 items-center ${feature.reverse ? "md:flex-row-reverse" : "md:flex-row"}`}
              >
                {/* Image */}
                <div className="w-full md:w-[60%] rounded-2xl overflow-hidden shadow-md shadow-primary/5 border border-border/30">
                  <img
                    src={feature.image}
                    alt={feature.alt}
                    className="w-full h-auto block"
                    loading="lazy"
                  />
                </div>

                {/* Text */}
                <div className="w-full md:w-[40%] flex flex-col justify-center gap-4">
                  <div className="inline-flex items-center gap-2.5 text-primary">
                    <Icon className="h-6 w-6" strokeWidth={2} />
                    <span className="text-sm font-semibold uppercase tracking-[0.15em]">{feature.title}</span>
                  </div>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
