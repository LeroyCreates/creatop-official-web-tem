import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useScrollReveal } from "@/hooks/useScrollReveal";

const faqs = [
  {
    question: "What does Creatop actually do?",
    answer:
      "Creatop helps TikTok Shop teams analyze high-performing videos, understand the hook and proof structure, and turn those patterns into clearer scripts, briefs, and repeatable creative workflows.",
  },
  {
    question: "Who is it built for?",
    answer:
      "The product is designed for TikTok Shop sellers, creators, affiliates, UGC teams, and growth operators who need better script quality and faster content output.",
  },
  {
    question: "Is this just another generic AI writer?",
    answer:
      "That is the point of differentiation. Creatop is positioned around TikTok Shop creative workflows, not generic copy generation. The site and content now reflect that operator-grade angle much more clearly.",
  },
  {
    question: "Can I start with the resource library before installing?",
    answer:
      "Yes. The blog, guides, and templates are there to help teams learn the frameworks first, then use the product to compress the workflow and produce output faster.",
  },
  {
    question: "Do I need a big team to use it?",
    answer:
      "No. Solo creators can use it for faster scripting, while larger UGC or growth teams can use it to align briefs, QA standards, and testing systems across multiple products.",
  },
];

export const FAQ = () => {
  const headerReveal = useScrollReveal({ threshold: 0.2 });
  const contentReveal = useScrollReveal({ threshold: 0.15, delay: 100 });

  return (
    <section className="bg-muted/30 py-24">
      <div className="container mx-auto px-6 lg:px-20">
        <div ref={headerReveal.ref} className={`mx-auto max-w-4xl text-center ${headerReveal.className}`}>
          <h2 className="text-4xl font-semibold tracking-tight lg:text-5xl">FAQ</h2>
          <p className="mt-4 text-lg leading-8 text-muted-foreground">
            A few of the questions buyers, creators, and operators usually ask before they install.
          </p>
        </div>

        <div
          ref={contentReveal.ref}
          className={`mx-auto mt-14 max-w-4xl rounded-[2rem] border border-border/70 bg-white p-5 shadow-sm sm:p-8 ${contentReveal.className}`}
        >
          <Accordion type="single" collapsible defaultValue="item-0">
            {faqs.map((faq, index) => (
              <AccordionItem key={faq.question} value={`item-${index}`}>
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
