import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { useLanguage } from "@/contexts/LanguageContext";

const Privacy = () => {
  const { language, t } = useLanguage();
  const isRTL = language === 'ar';

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.creatop.ai/" },
      { "@type": "ListItem", "position": 2, "name": "Privacy Policy", "item": "https://www.creatop.ai/privacy" }
    ]
  };

  return (
    <>
      <SEO 
        title="Privacy Policy | Creatop - AI TikTok Script Generator"
        description="Read Creatop's privacy policy. Learn how we protect your data while you use our AI TikTok script generator and video analysis Chrome extension."
        canonical="https://www.creatop.ai/privacy"
        schema={breadcrumbSchema}
      />
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main 
        dir={isRTL ? 'rtl' : 'ltr'} 
        className={`flex-1 container mx-auto px-6 lg:px-20 py-24 ${isRTL ? 'text-right' : 'text-left'}`}
      >
        {/* Title */}
        <h1 className="text-4xl lg:text-5xl font-bold mb-4">
          {t.privacy.title}
        </h1>
        
        {/* Effective Date */}
        <p className="text-lg text-muted-foreground mb-12">
          {t.privacy.effectiveDate}
        </p>

        {/* Sections */}
        <div className="space-y-8 max-w-4xl">
          {t.privacy.sections.map((section, index) => (
            <section key={index}>
              <h2 className="text-2xl font-semibold mb-4">
                {section.title}
              </h2>
              <div 
                className="text-muted-foreground leading-relaxed whitespace-pre-line"
                dangerouslySetInnerHTML={{ __html: section.content }}
              />
            </section>
          ))}
        </div>

        {/* Contact Section */}
        <div className="mt-16 p-8 bg-muted/30 rounded-lg max-w-4xl">
          <h2 className="text-2xl font-semibold mb-4">
            {t.privacy.contact.title}
          </h2>
          <p className="text-muted-foreground">
            {t.privacy.contact.description}{' '}
            <a 
              href={`mailto:${t.privacy.contact.email}`}
              className="text-primary hover:underline font-medium"
            >
              {t.privacy.contact.email}
            </a>
          </p>
        </div>
      </main>

      <Footer />
    </div>
    </>
  );
};

export default Privacy;
