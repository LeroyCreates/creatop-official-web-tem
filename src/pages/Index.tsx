import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { PainPoints } from "@/components/PainPoints";
import { Features } from "@/components/Features";
import { UseCases } from "@/components/UseCases";
import { Comparison } from "@/components/Comparison";
import { ScriptLibrary } from "@/components/ScriptLibrary";
import { Pricing } from "@/components/Pricing";
import { FAQ } from "@/components/FAQ";
import { FinalCTA } from "@/components/FinalCTA";
import { Footer } from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen">
      <Navbar />
      <Hero />
      <div id="pain-points">
        <PainPoints />
      </div>
      <div id="features">
        <Features />
      </div>
      <ScriptLibrary />
      <UseCases />
      <Comparison />
      <div id="pricing">
        <Pricing />
      </div>
      <FAQ />
      <FinalCTA />
      <Footer />
    </div>
  );
};

export default Index;
