import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { LocalizedLink } from "@/components/LocalizedLink";
import { useLanguage } from "@/contexts/LanguageContext";

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <>
      <SEOHead
        title="Page not found | Creatop.ai"
        description="The page you were looking for does not exist. Explore Creatop's homepage, blog, guides, templates, or resources instead."
        noindex
      />
      <div className="min-h-screen bg-[linear-gradient(180deg,#ffffff_0%,#f8f8ff_100%)] text-foreground">
        <Navbar />
        <main className="container mx-auto flex min-h-[70vh] flex-col items-center justify-center px-6 pt-28 text-center lg:px-20">
          <div className="rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">404</div>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">{t.notFound.title}</h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
            {t.notFound.description}
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg" className="rounded-full">
              <LocalizedLink to="/">{t.notFound.goHome}</LocalizedLink>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full">
              <LocalizedLink to="/resources">{t.notFound.browseResources}</LocalizedLink>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
}
