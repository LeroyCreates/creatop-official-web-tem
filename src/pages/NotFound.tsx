import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export default function NotFound() {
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
          <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">This page is not in the library.</h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
            Try the homepage or jump into the new content hubs for blog posts, guides, templates, and conversion-focused resources.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg" className="rounded-full">
              <Link to="/">Go home</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full">
              <Link to="/resources">Browse resources</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
}
