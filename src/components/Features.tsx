import featureAnalysis from "@/assets/feature-analysis-new.jpg";
import featureScript from "@/assets/feature-script-new.jpg";
import featureCheck from "@/assets/feature-check-new.jpg";
import featureLibrary from "@/assets/feature-library-new.jpg";
import { BarChart3, FileText, ShieldCheck, FolderOpen, ArrowRight } from "lucide-react";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { Link } from "react-router-dom";

const features = [
  {
    image: featureAnalysis,
    alt: "Creatop AI deep video analysis with scene breakdown and data insights",
    icon: BarChart3,
    title: "Deep Video Analysis",
    description: "Decode any viral video — hooks, structure, engagement — into replicable insights.",
    badge: "Most Popular",
    reverse: false,
    tryHref: "/tools/video-analyzer/use",
  },
  {
    image: featureScript,
    alt: "Creatop AI script rewriter generating high-converting TikTok Shop scripts",
    icon: FileText,
    title: "AI Script Rewriter",
    description: "One click to turn trending content into product-ready scripts with optimized hooks and CTAs.",
    badge: "Time Saver",
    reverse: true,
    tryHref: "/tools/script-generator/use",
  },
  {
    image: featureCheck,
    alt: "Creatop smart safety check detecting banned words and compliance issues",
    icon: ShieldCheck,
    title: "Smart Safety Check",
    description: "Auto-scan for banned words and policy violations before publishing. Stay safe, ship fast.",
    badge: "Risk Guard",
    reverse: false,
    tryHref: "/tools/banned-words/use",
  },
  {
    image: featureLibrary,
    alt: "Creatop personal creative asset library for organizing TikTok viral content",
    icon: FolderOpen,
    title: "Creative Asset Library",
    description: "Save and organize winning creatives into a searchable, team-ready vault.",
    badge: "Team Ready",
    reverse: true,
    tryHref: "/library",
  },
];

function FeatureBlock({ feature, index }: { feature: typeof features[0]; index: number }) {
  const Icon = feature.icon;
  const imgReveal = useScrollReveal({
    threshold: 0.15,
    direction: feature.reverse ? "right" : "left",
  });
  const textReveal = useScrollReveal({
    threshold: 0.15,
    delay: 150,
    direction: feature.reverse ? "left" : "right",
  });

  return (
    <div
      className={`flex flex-col gap-8 items-center sm:gap-10 ${feature.reverse ? "md:flex-row-reverse" : "md:flex-row"}`}
    >
      {/* Image with 3D hover */}
      <div
        ref={imgReveal.ref}
        className={`group perspective-1000 w-full md:w-[60%] ${imgReveal.className}`}
      >
        <div className="transform-style-3d hover-tilt-card rounded-2xl overflow-hidden shadow-md shadow-primary/5 border border-border/30 transition-shadow duration-300 hover:shadow-xl hover:shadow-primary/10">
          <img
            src={feature.image}
            alt={feature.alt}
            className="w-full h-auto block transition-transform duration-500 group-hover:scale-[1.02]"
            loading="lazy"
          />
          {/* Bottom gradient shadow for depth */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/5 to-transparent" />
        </div>
      </div>

      {/* Text */}
      <div
        ref={textReveal.ref}
        className={`w-full md:w-[40%] flex flex-col justify-center gap-4 ${textReveal.className}`}
      >
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-2.5 text-primary">
            <Icon className="h-6 w-6" strokeWidth={2} />
            <span className="text-sm font-semibold uppercase tracking-[0.15em]">{feature.title}</span>
          </div>
        </div>
        <p className="text-lg text-muted-foreground leading-relaxed">
          {feature.description}
        </p>
        <Link
          to={feature.tryHref}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline transition-colors group"
        >
          Try Now
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}

export const Features = () => {
  const headerReveal = useScrollReveal({ threshold: 0.2 });

  return (
    <section className="py-24">
      <div className="container mx-auto px-6 lg:px-20">
        <div ref={headerReveal.ref} className={`text-center mb-16 ${headerReveal.className}`}>
          <div className="text-sm font-medium uppercase tracking-[0.2em] text-primary mb-4">Product</div>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            A Creative System For Conversion.
          </h2>
        </div>

        <div className="flex flex-col gap-20 sm:gap-24 max-w-5xl mx-auto">
          {features.map((feature, index) => (
            <FeatureBlock key={index} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};
