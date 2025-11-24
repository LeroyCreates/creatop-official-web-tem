import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "我需要注册账号才能使用吗？",
    answer: "不需要繁琐的注册流程。只需安装 Chrome 插件，即可立即使用 Google 账号快捷登录并开始免费试用。",
  },
  {
    question: "免费版额度用完后怎么办？",
    answer: "免费版的 3 次分析额度用完后，您可以在插件内随时订阅 Standard 或 Professional 计划",
  },
  {
    question: "支持哪些语言的脚本生成？",
    answer: "Creatop 支持全球主流语言，包括英语、西班牙语、印尼语、泰语等，帮助您轻松布局全球 TikTok 市场",
  },
];

export const FAQ = () => {
  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-6 lg:px-20">
        <h2 className="text-4xl lg:text-5xl font-bold text-center mb-16">
          常见问题
        </h2>
        
        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible defaultValue="item-0">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left text-lg font-semibold hover:text-primary">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed pt-2">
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
