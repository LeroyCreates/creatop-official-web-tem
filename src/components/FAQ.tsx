import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useLanguage } from "@/contexts/LanguageContext";

export const FAQ = () => {
  const { t } = useLanguage();
  const headerReveal = useScrollReveal({ threshold: 0.2 });
  const contentReveal = useScrollReveal({ threshold: 0.15, delay: 100 });

  return (
    <section className="bg-muted/30 py-24">
      <div className="container mx-auto px-6 lg:px-20">
        <div ref={headerReveal.ref} className={`mx-auto max-w-4xl text-center ${headerReveal.className}`}>
          <h2 className="text-4xl font-semibold tracking-tight lg:text-5xl">{t.faq.title}</h2>
          <p className="mt-4 text-lg leading-8 text-muted-foreground">
            {t.faq.subtitle || "A few of the questions buyers, creators, and operators usually ask before they install."}
          </p>
        </div>

        <div
          ref={contentReveal.ref}
          className={`mx-auto mt-14 max-w-4xl rounded-[2rem] border border-border/70 bg-white p-5 shadow-sm sm:p-8 ${contentReveal.className}`}
        >
          <Accordion type="single" collapsible defaultValue="item-0">
            {t.faq.items.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left text-lg font-semibold hover:text-primary">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="pt-3 text-base leading-7 text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};
