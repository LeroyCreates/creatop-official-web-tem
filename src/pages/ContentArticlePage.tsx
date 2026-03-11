import { Footer } from "@/components/Footer";
import { MarkdownContent } from "@/components/MarkdownContent";
import { Navbar } from "@/components/Navbar";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getContentBySlug, getRelatedContent } from "@/content";
import type { ContentCollection } from "@/content/types";
import { format } from "date-fns";
import { ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";

interface ContentArticlePageProps {
  collection: ContentCollection;
}

export default function ContentArticlePage({ collection }: ContentArticlePageProps) {
  const { slug } = useParams();
  const item = slug ? getContentBySlug(collection, slug) : undefined;

  if (!item) {
    return <Navigate to={`/${collection}`} replace />;
  }

  const related = getRelatedContent(item, 3);
  const breadcrumbs = [
    { name: "Home", url: "/" },
    { name: item.collectionLabel, url: `/${item.collection}` },
    { name: item.title, url: item.recommendedUrl },
  ];

  return (
    <>
      <SEOHead
        title={`${item.metaTitle} | Creatop.ai`}
        description={item.metaDescription}
        canonical={`https://www.creatop.ai${item.recommendedUrl}`}
        breadcrumbs={breadcrumbs}
        keywords={[item.primaryKeyword, ...item.secondaryKeywords]}
        article={{
          title: item.title,
          description: item.metaDescription,
          publishedTime: item.publishedAt,
          modifiedTime: item.updatedAt,
          author: item.author,
          section: item.collectionLabel,
          tags: item.tags,
        }}
      />
      <div className="min-h-screen bg-white text-foreground">
        <Navbar />
        <main className="pb-20 pt-28">
          <section className="container mx-auto px-6 lg:px-20">
            <div className="mx-auto max-w-4xl">
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <Link to={`/${item.collection}`} className="rounded-full bg-primary/10 px-3 py-1 font-medium text-primary">
                  {item.collectionLabel}
                </Link>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-4 w-4" />
                  {format(new Date(item.publishedAt), "MMMM d, yyyy")}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-4 w-4" />
                  {item.readTime}
                </span>
              </div>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                {item.title}
              </h1>
              <p className="mt-6 text-lg leading-8 text-muted-foreground">{item.metaDescription}</p>

              <div className="mt-8 flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="container mx-auto mt-12 grid gap-10 px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-20">
            <article className="min-w-0">
              <Card className="rounded-[2rem] border border-border/70 p-8 shadow-sm sm:p-12">
                <MarkdownContent markdown={item.body} />
              </Card>
            </article>

            <aside className="space-y-6">
              <Card className="rounded-[2rem] border border-border/70 bg-[linear-gradient(135deg,rgba(124,58,237,0.08),rgba(255,255,255,1))] p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">Build faster with Creatop</div>
                <h2 className="mt-3 text-2xl font-semibold">Turn winning TikTok patterns into repeatable scripts.</h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  Analyze viral videos, generate product scripts, structure creator briefs, and move from research to posting faster.
                </p>
                <div className="mt-6 flex flex-col gap-3">
                  <Button asChild size="lg">
                    <a
                      href="https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Add Creatop to Chrome
                    </a>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link to="/resources">Browse the full library</Link>
                  </Button>
                </div>
              </Card>

              <Card className="rounded-[2rem] border border-border/70 p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">Related reading</div>
                <div className="mt-4 space-y-4">
                  {related.map((entry) => (
                    <Link key={entry.slug} to={entry.recommendedUrl} className="group block rounded-2xl border border-border/70 p-4 transition hover:border-primary/40 hover:bg-primary/5">
                      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{entry.collectionLabel}</div>
                      <div className="mt-2 text-base font-semibold text-foreground group-hover:text-primary">{entry.title}</div>
                      <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{entry.readTime}</span>
                        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1 group-hover:text-primary" />
                      </div>
                    </Link>
                  ))}
                </div>
              </Card>
            </aside>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
