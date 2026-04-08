/**
 * SEO configuration for all free tools.
 * Each tool has targeted long-tail keywords, unique meta descriptions,
 * Schema.org structured data config, and FAQ content for rich snippets.
 */

export interface FreeToolFAQ {
  question: string;
  answer: string;
}

export interface FreeToolStep {
  name: string;
  text: string;
}

export interface FreeToolTip {
  title: string;
  text: string;
}

export interface FreeToolSEOConfig {
  slug: string;
  title: string;
  description: string;
  keywords: string[];
  h1: string;
  /** Short intro paragraph shown below H1 for on-page SEO */
  intro: string;
  /** Step-by-step how-to guide → HowTo schema + visible section */
  howToSteps: FreeToolStep[];
  /** Pro tips for deeper on-page content */
  tips: FreeToolTip[];
  faqs: FreeToolFAQ[];
  /** Related free tools for internal linking */
  relatedTools: string[];
  /** CTA text pointing to the paid tool */
  ctaText: string;
  ctaLink: string;
}

export const FREE_TOOLS_SEO: Record<string, FreeToolSEOConfig> = {
  "character-counter": {
    slug: "character-counter",
    title: "Free TikTok Character Counter — Check Caption & Bio Limits | Creatop",
    description:
      "Count characters for TikTok captions, bios, Instagram, YouTube titles & more. Real-time character limit checker for all social media platforms. Free, no signup required.",
    keywords: [
      "tiktok character counter",
      "tiktok caption character limit",
      "social media character counter",
      "tiktok bio character limit",
      "instagram caption length",
      "youtube title character limit",
      "free character counter tool",
    ],
    h1: "Free Social Media Character Counter",
    intro:
      "Check character limits for TikTok captions, bios, Instagram posts, YouTube titles, and more — all in one place. Paste your text and instantly see how many characters you've used and how many remain. TikTok captions allow up to 2,200 characters, but viral posts typically stay under 150. Free, no signup required, works across every major social platform.",
    howToSteps: [
      { name: "Paste your text", text: "Copy and paste your TikTok caption, bio, or social media text into the input field." },
      { name: "Select the platform", text: "Choose the social media platform (TikTok, Instagram, YouTube, etc.) to see the relevant character limit." },
      { name: "Check the count", text: "The tool instantly shows your character count and how many characters remain before hitting the platform limit." },
      { name: "Edit if needed", text: "If you're over the limit, trim your text directly in the editor until it fits perfectly." },
    ],
    tips: [
      { title: "Front-load your message", text: "TikTok only shows the first ~55 characters of a caption before 'See more'. Put your hook first." },
      { title: "Use line breaks strategically", text: "Line breaks count as characters but improve readability. Use them to separate key points in your caption." },
      { title: "Emoji character counts vary", text: "Most emojis count as 2 characters. Factor this in when you're close to the limit." },
    ],
    faqs: [
      {
        question: "What is the TikTok caption character limit?",
        answer:
          "TikTok allows up to 2,200 characters for video captions. However, shorter captions (under 150 characters) tend to perform better for engagement.",
      },
      {
        question: "How many characters can a TikTok bio have?",
        answer:
          "TikTok bios have a maximum limit of 80 characters. Make every character count by including your niche and a call-to-action.",
      },
      {
        question: "Is this character counter free to use?",
        answer:
          "Yes, this tool is 100% free with no signup required. Use it unlimited times to check character counts across all major social media platforms.",
      },
    ],
    relatedTools: ["hashtag-generator", "username-generator", "best-time-to-post"],
    ctaText: "Need AI-powered TikTok scripts that fit perfectly? Try Creatop's Script Generator",
    ctaLink: "/tools/script-generator",
  },

  "hashtag-generator": {
    slug: "hashtag-generator",
    title: "Free TikTok Hashtag Generator — Find Trending Hashtags by Niche | Creatop",
    description:
      "Generate trending TikTok hashtags by niche. Get high-reach, growing, and long-tail hashtag suggestions for fitness, beauty, food, tech & more. Free tool, no signup.",
    keywords: [
      "tiktok hashtag generator",
      "trending tiktok hashtags",
      "tiktok hashtag strategy",
      "best hashtags for tiktok",
      "hashtag generator free",
      "tiktok niche hashtags",
      "viral tiktok hashtags 2026",
    ],
    h1: "Free TikTok Hashtag Generator",
    intro:
      "Find the best hashtags for your TikTok niche. Get a curated mix of trending, growing, and long-tail hashtag suggestions to maximize your video reach and discoverability. Whether you're in beauty, food, fitness, tech, or TikTok Shop, this free generator surfaces the right tags to help your content land in front of the right audience — no signup required.",
    howToSteps: [
      { name: "Enter your niche", text: "Type your content niche (e.g., fitness, cooking, beauty) into the generator." },
      { name: "Browse suggestions", text: "Review the AI-generated hashtags sorted by reach, growth rate, and competition level." },
      { name: "Mix hashtag types", text: "Select a mix of high-reach trending hashtags, medium-reach niche tags, and low-competition long-tail hashtags." },
      { name: "Copy and use", text: "Copy your selected hashtags with one click and paste them into your TikTok caption before posting." },
    ],
    tips: [
      { title: "Use the 3-5-2 strategy", text: "Use 3 broad hashtags, 5 niche-specific ones, and 2 long-tail hashtags for optimal discoverability." },
      { title: "Rotate hashtags regularly", text: "Don't use the same hashtag set on every post. TikTok may flag repetitive hashtag use as spammy behavior." },
      { title: "Check trending sounds too", text: "Pair trending hashtags with trending sounds for a double algorithm boost on your TikTok content." },
    ],
    faqs: [
      {
        question: "How many hashtags should I use on TikTok?",
        answer:
          "TikTok recommends 3-5 relevant hashtags per video. Mix high-reach trending hashtags with niche-specific long-tail tags for the best results.",
      },
      {
        question: "Do hashtags actually help on TikTok?",
        answer:
          "Yes, hashtags help TikTok's algorithm categorize your content and show it to the right audience. Strategic hashtag use can significantly increase video reach.",
      },
      {
        question: "What are long-tail hashtags?",
        answer:
          "Long-tail hashtags are specific, lower-competition tags (e.g., #30DayFitnessChallenge vs #Fitness). They help you reach a targeted audience with less competition.",
      },
    ],
    relatedTools: ["best-time-to-post", "engagement-calculator", "character-counter"],
    ctaText: "Want AI to write your entire TikTok script with optimized hashtags? Try Creatop",
    ctaLink: "/tools/script-generator",
  },

  "username-generator": {
    slug: "username-generator",
    title: "Free TikTok Username Generator — Creative Username Ideas | Creatop",
    description:
      "Generate unique TikTok username ideas based on your niche, name, and style. Get creative, memorable, and available username suggestions. Free tool, instant results.",
    keywords: [
      "tiktok username generator",
      "tiktok username ideas",
      "creative tiktok names",
      "tiktok name generator",
      "cool tiktok usernames",
      "tiktok shop username ideas",
      "social media username generator",
    ],
    h1: "Free TikTok Username Generator",
    intro:
      "Create unique, memorable TikTok usernames that match your brand and niche. Enter your content category and style preferences to get instant handle ideas that are catchy, search-friendly, and available. Your username is the first thing potential followers see — make it reflect your content before you post a single video. Built for creators, sellers, and TikTok Shop teams.",
    howToSteps: [
      { name: "Enter your name or brand", text: "Type your real name, brand name, or a keyword related to your content niche." },
      { name: "Choose a style", text: "Select from creative styles like professional, playful, aesthetic, or catchy to match your brand vibe." },
      { name: "Browse generated names", text: "Review multiple AI-generated username suggestions tailored to your input and style." },
      { name: "Check availability", text: "Copy your favorite username and search for it on TikTok to verify it's available." },
    ],
    tips: [
      { title: "Keep it under 15 characters", text: "Shorter usernames are easier to remember, type, and tag. Aim for brevity." },
      { title: "Avoid numbers and underscores", text: "Clean, letter-only usernames look more professional and are easier to share verbally." },
      { title: "Match across platforms", text: "Try to secure the same username on TikTok, Instagram, and YouTube for consistent branding." },
    ],
    faqs: [
      {
        question: "What makes a good TikTok username?",
        answer:
          "A good TikTok username is short (under 24 characters), easy to remember, related to your niche, and doesn't use too many numbers or special characters.",
      },
      {
        question: "Can I change my TikTok username?",
        answer:
          "Yes, you can change your TikTok username once every 30 days. Go to Profile > Edit Profile > Username to make changes.",
      },
      {
        question: "How do I check if a TikTok username is available?",
        answer:
          "Search for the username on TikTok or try to change your username to it. Our generator creates unique combinations that are more likely to be available.",
      },
    ],
    relatedTools: ["character-counter", "hashtag-generator", "engagement-calculator"],
    ctaText: "Build your TikTok brand with AI-powered content creation tools",
    ctaLink: "/tools",
  },

  "best-time-to-post": {
    slug: "best-time-to-post",
    title: "Best Time to Post on TikTok — Free Posting Schedule Guide | Creatop",
    description:
      "Find the best times to post on TikTok for maximum engagement. Get optimized posting schedules by timezone and day of week. Data-driven recommendations, free tool.",
    keywords: [
      "best time to post on tiktok",
      "tiktok posting schedule",
      "when to post on tiktok",
      "tiktok best posting times 2026",
      "optimal tiktok posting time",
      "tiktok engagement times",
      "tiktok algorithm timing",
    ],
    h1: "Best Time to Post on TikTok",
    intro:
      "Maximize your TikTok engagement with data-driven posting times. Select your timezone to see the optimal hours and days to publish your videos, based on when your target audience is most active on the platform. TikTok's algorithm rewards early engagement — timing your post correctly in the first two hours dramatically increases your chances of hitting the For You page.",
    howToSteps: [
      { name: "Select your timezone", text: "Choose your local timezone so the posting times are displayed accurately for your region." },
      { name: "Review the heatmap", text: "Check the weekly heatmap showing high, medium, and low engagement periods for each day." },
      { name: "Identify peak windows", text: "Note the green (best) time slots — these are when your target audience is most active." },
      { name: "Schedule your posts", text: "Plan your content calendar around the recommended posting windows for maximum reach." },
    ],
    tips: [
      { title: "Test during off-peak hours too", text: "Less competition during off-peak times can sometimes mean more visibility for your content." },
      { title: "Consider your audience's timezone", text: "If your audience is global, post at times that overlap peak hours in your top 2-3 audience regions." },
      { title: "Track and adjust", text: "Use TikTok Analytics to compare your results with the recommended times and refine your schedule." },
    ],
    faqs: [
      {
        question: "What is the best time to post on TikTok?",
        answer:
          "The best general times are Tuesday-Thursday between 10 AM-12 PM and 7 PM-9 PM in your local timezone. However, optimal times vary by niche and audience location.",
      },
      {
        question: "Does posting time really affect TikTok views?",
        answer:
          "Yes, posting when your audience is most active increases initial engagement, which signals TikTok's algorithm to push your video to more users on the For You page.",
      },
      {
        question: "How often should I post on TikTok?",
        answer:
          "TikTok recommends posting 1-4 times per day. Consistency matters more than frequency — find a sustainable schedule and stick to it.",
      },
    ],
    relatedTools: ["hashtag-generator", "engagement-calculator", "script-timer"],
    ctaText: "Create viral TikTok scripts in seconds with Creatop's AI Script Generator",
    ctaLink: "/tools/script-generator",
  },

  "engagement-calculator": {
    slug: "engagement-calculator",
    title: "Free TikTok Engagement Rate Calculator — Measure Your Performance | Creatop",
    description:
      "Calculate your TikTok engagement rate instantly. Enter your views, likes, comments, and shares to benchmark your performance against industry averages. Free calculator.",
    keywords: [
      "tiktok engagement rate calculator",
      "tiktok engagement rate",
      "calculate engagement rate",
      "tiktok analytics tool",
      "social media engagement calculator",
      "tiktok performance metrics",
      "influencer engagement rate",
    ],
    h1: "Free TikTok Engagement Rate Calculator",
    intro:
      "Measure your TikTok performance with our free engagement rate calculator. Enter your likes, comments, shares, and follower count to get your exact engagement rate — then compare it against industry benchmarks for your niche. A healthy TikTok engagement rate sits between 4–18%. This tool shows exactly where you stand and what metrics to focus on.",
    howToSteps: [
      { name: "Enter your metrics", text: "Input your video views, likes, comments, shares, and saves from TikTok Analytics." },
      { name: "Calculate your rate", text: "Click calculate to instantly see your engagement rate as a percentage." },
      { name: "Compare to benchmarks", text: "See how your rate stacks up against industry averages for your follower count range." },
      { name: "Get improvement tips", text: "Review personalized suggestions to boost your engagement rate based on your results." },
    ],
    tips: [
      { title: "Track weekly, not daily", text: "Individual video performance fluctuates. Track your average engagement rate weekly for more meaningful trends." },
      { title: "Comments matter most", text: "TikTok's algorithm weighs comments heavily. Ask questions in your captions to encourage comment engagement." },
      { title: "Benchmark by niche", text: "A 3% engagement rate in finance is excellent, while 8% might be average in beauty. Compare within your niche." },
    ],
    faqs: [
      {
        question: "What is a good TikTok engagement rate?",
        answer:
          "A good TikTok engagement rate is 4-6%. Rates above 10% are considered excellent. Engagement rates vary by follower count — smaller accounts typically have higher rates.",
      },
      {
        question: "How is TikTok engagement rate calculated?",
        answer:
          "TikTok engagement rate = (Likes + Comments + Shares) / Views × 100. Some calculations also include saves and profile visits.",
      },
      {
        question: "Why is my engagement rate dropping?",
        answer:
          "Common causes include posting at wrong times, inconsistent content quality, not engaging with comments, or the algorithm testing your content with new audiences.",
      },
    ],
    relatedTools: ["best-time-to-post", "hashtag-generator", "character-counter"],
    ctaText: "Boost your engagement with AI-optimized TikTok scripts",
    ctaLink: "/tools/script-generator",
  },

  "script-timer": {
    slug: "script-timer",
    title: "Free TikTok Script Timer — Estimate Video Duration from Text | Creatop",
    description:
      "Estimate your TikTok video duration from script text. Calculate speaking time based on word count and speaking pace. Perfect for planning 15s, 30s, and 60s videos. Free tool.",
    keywords: [
      "tiktok script timer",
      "video script length calculator",
      "words to video duration",
      "tiktok video length planner",
      "script word count timer",
      "speaking rate calculator",
      "tiktok script duration",
    ],
    h1: "Free TikTok Script Timer",
    intro:
      "Plan your TikTok video length perfectly before you ever press record. Paste your script to see estimated read-aloud duration at slow, normal, and fast speaking speeds. Ideal for hitting 15-second, 30-second, 60-second, and 3-minute TikTok formats precisely. Stop over-running your time slot — know exactly how long your script runs before you film.",
    howToSteps: [
      { name: "Paste your script", text: "Copy and paste your TikTok video script or voiceover text into the input field." },
      { name: "Adjust speaking speed", text: "Select your speaking pace — slow (120 wpm), normal (150 wpm), or fast (180 wpm)." },
      { name: "Check the duration", text: "See the estimated video duration in seconds and minutes based on your word count and pace." },
      { name: "Trim or expand", text: "Edit your script to match your target duration — 15s, 30s, or 60s for TikTok." },
    ],
    tips: [
      { title: "Write for 30 seconds first", text: "30-second videos have the best average completion rate on TikTok. Start there and adjust." },
      { title: "Add pause markers", text: "Include natural pause points in your script for emphasis — they add 0.5-1s each but boost retention." },
      { title: "Read aloud to verify", text: "The timer gives estimates; always do a live read-through for the most accurate timing." },
    ],
    faqs: [
      {
        question: "How many words fit in a 30-second TikTok?",
        answer:
          "At a normal speaking pace (150 words/min), about 75 words fit in 30 seconds. For faster-paced TikTok content (180 words/min), you can fit around 90 words.",
      },
      {
        question: "What is the ideal TikTok video length?",
        answer:
          "For TikTok Shop product videos, 30-60 seconds performs best. For organic content, videos between 21-34 seconds tend to get the highest completion rates.",
      },
      {
        question: "How do I time my TikTok script?",
        answer:
          "Paste your script into our timer tool to get instant duration estimates. Adjust speaking speed between slow (120 wpm) and fast (180 wpm) to match your style.",
      },
    ],
    relatedTools: ["character-counter", "best-time-to-post", "banned-words-checker"],
    ctaText: "Let AI write perfectly-timed TikTok scripts for you",
    ctaLink: "/tools/script-generator",
  },

  "utm-builder": {
    slug: "utm-builder",
    title: "Free UTM Link Builder — Track TikTok Campaign Performance | Creatop",
    description:
      "Build UTM tracking links for TikTok campaigns. Generate properly formatted UTM parameters for source, medium, campaign, and content. Free UTM builder with templates.",
    keywords: [
      "utm builder",
      "utm link generator",
      "tiktok utm tracking",
      "campaign url builder",
      "utm parameters generator",
      "google analytics utm builder",
      "tiktok shop tracking links",
    ],
    h1: "Free UTM Link Builder for TikTok",
    intro:
      "Create UTM tracking links to accurately measure your TikTok campaign performance in Google Analytics or any analytics platform. Pre-built templates for TikTok Shop affiliate links, paid ads, and organic posts make setup instant. Stop guessing which videos drive sales — tag every link and see exactly where your traffic and conversions are coming from.",
    howToSteps: [
      { name: "Enter your URL", text: "Paste the destination URL you want to track (your website, landing page, or product link)." },
      { name: "Fill UTM parameters", text: "Set the source (tiktok), medium (social/paid), campaign name, and optional content identifier." },
      { name: "Use a template", text: "Or choose from pre-built templates for TikTok Shop, TikTok Ads, or organic bio links." },
      { name: "Copy the tagged URL", text: "Copy the generated UTM link and use it in your TikTok bio, product links, or ad campaigns." },
    ],
    tips: [
      { title: "Use consistent naming", text: "Stick to lowercase and hyphens (e.g., 'spring-sale-2026') so your analytics data stays clean and easy to filter." },
      { title: "Shorten for bio links", text: "UTM links are long. Use a URL shortener like Bitly for TikTok bio links to keep them clean." },
      { title: "Tag every campaign", text: "Even organic TikTok bio links should have UTM tags so you can measure their traffic contribution." },
    ],
    faqs: [
      {
        question: "What are UTM parameters?",
        answer:
          "UTM parameters are tags added to URLs that help track where your traffic comes from. They include source (tiktok), medium (social), campaign name, and content identifier.",
      },
      {
        question: "How do I track TikTok Shop sales with UTM?",
        answer:
          "Add UTM parameters to your TikTok bio link or product URLs. Set source=tiktok, medium=social, and campaign=your-campaign-name to track conversions in Google Analytics.",
      },
      {
        question: "Do UTM links work on TikTok?",
        answer:
          "Yes, UTM links work in TikTok bios, TikTok Shop product links, and ad campaign URLs. They help you track which content drives the most traffic and sales.",
      },
    ],
    relatedTools: ["engagement-calculator", "best-time-to-post", "hashtag-generator"],
    ctaText: "Analyze your TikTok ad performance with Creatop's Video Analyzer",
    ctaLink: "/tools/video-analyzer",
  },

  "banned-words-checker": {
    slug: "banned-words-checker",
    title: "Free TikTok Banned Words Checker — Avoid Shadowbans | Creatop",
    description:
      "Check if your TikTok caption or script contains banned or restricted words that could trigger shadowban or content suppression. Free instant checker, no signup.",
    keywords: [
      "tiktok banned words checker",
      "tiktok shadowban checker",
      "tiktok restricted words",
      "tiktok content moderation",
      "avoid tiktok shadowban",
      "tiktok banned words list",
      "tiktok shop banned words",
    ],
    h1: "Free TikTok Banned Words Checker",
    intro:
      "Scan your TikTok scripts and captions for words that could trigger content suppression, reduced reach, or shadowban before you post. TikTok's algorithm quietly filters content containing flagged terms — often without notifying the creator. Paste your caption or script here to catch risky language across finance, health, and restricted product categories. Stay visible and protect your reach.",
    howToSteps: [
      { name: "Paste your content", text: "Copy your TikTok caption, script, or product description into the checker." },
      { name: "Run the scan", text: "Click scan to check your text against our database of TikTok banned and restricted words." },
      { name: "Review flagged words", text: "See highlighted words that may trigger content suppression, with risk level indicators." },
      { name: "Replace and recheck", text: "Swap flagged words with safe alternatives and run the scan again until your content is clean." },
    ],
    tips: [
      { title: "Check before every post", text: "TikTok's restricted word list changes frequently. Always scan your content before publishing." },
      { title: "Watch out for TikTok Shop terms", text: "Words like 'cure', 'guarantee', and medical claims are especially risky for TikTok Shop content." },
      { title: "Use creative spelling carefully", text: "While creators use 'unalive' or 'seggs', TikTok's AI is getting better at catching workarounds." },
    ],
    faqs: [
      {
        question: "What words are banned on TikTok?",
        answer:
          "TikTok restricts words related to violence, drugs, explicit content, and certain health claims. For TikTok Shop, additional commercial terms like 'miracle cure' or 'guaranteed results' are flagged.",
      },
      {
        question: "How do I know if I'm shadowbanned on TikTok?",
        answer:
          "Signs of a shadowban include sudden drops in views, your videos not appearing in hashtag searches, and the For You page not showing your content. Our checker helps prevent this.",
      },
      {
        question: "Can banned words affect TikTok Shop listings?",
        answer:
          "Yes, TikTok Shop has stricter content policies. Using banned words in product descriptions or live streams can result in listing removal or account penalties.",
      },
    ],
    relatedTools: ["character-counter", "script-timer", "hashtag-generator"],
    ctaText: "Get AI scripts pre-checked for TikTok compliance with Creatop",
    ctaLink: "/tools/script-generator",
  },

  "thumbnail-maker": {
    slug: "thumbnail-maker",
    title: "Free TikTok Thumbnail Maker — Create Eye-Catching Video Covers | Creatop",
    description:
      "Create professional TikTok video thumbnails with text overlays, filters, and effects. No design skills needed. Export in perfect TikTok dimensions. Free online tool.",
    keywords: [
      "tiktok thumbnail maker",
      "tiktok video cover creator",
      "tiktok thumbnail generator",
      "create tiktok thumbnail",
      "video thumbnail maker free",
      "tiktok cover image editor",
      "social media thumbnail creator",
    ],
    h1: "Free TikTok Thumbnail Maker",
    intro:
      "Design scroll-stopping TikTok video covers in seconds — entirely in your browser. Upload a still from your video, add bold text overlays, adjust brightness and contrast, apply background blur, and export at TikTok's exact recommended dimensions. No design skills required, no software to install. A great thumbnail dramatically increases click-through rate on your profile grid and search results.",
    howToSteps: [
      { name: "Upload your image", text: "Upload a video frame or image that you want to use as your TikTok thumbnail." },
      { name: "Add text overlays", text: "Add up to 3 text layers with customizable fonts, colors, and stroke effects." },
      { name: "Apply effects", text: "Adjust brightness, contrast, blur, and other visual effects to make your thumbnail pop." },
      { name: "Export and use", text: "Download your thumbnail at 1080x1920 resolution, ready to set as your TikTok video cover." },
    ],
    tips: [
      { title: "Use contrasting text colors", text: "White text with a dark stroke (or vice versa) is readable on any background. Avoid subtle color combinations." },
      { title: "Keep text minimal", text: "3-5 words maximum on a thumbnail. It needs to be readable at tiny sizes in the TikTok grid view." },
      { title: "Show emotion or action", text: "Thumbnails with faces showing strong emotions or mid-action shots get significantly higher click rates." },
    ],
    faqs: [
      {
        question: "What size should a TikTok thumbnail be?",
        answer:
          "TikTok thumbnails should be 1080x1920 pixels (9:16 aspect ratio). Our tool automatically outputs in this dimension for optimal display on the platform.",
      },
      {
        question: "Can I add text to my TikTok thumbnail?",
        answer:
          "Yes, our tool supports multiple text layers with customizable fonts, colors, stroke outlines, and shadow effects. Add up to 3 text layers to create compelling covers.",
      },
      {
        question: "Do TikTok thumbnails affect views?",
        answer:
          "Yes, custom thumbnails can increase click-through rates on your profile page. Videos with clear, text-enhanced thumbnails get more intentional views from profile visitors.",
      },
    ],
    relatedTools: ["background-remover", "image-compressor", "color-palette-generator"],
    ctaText: "Create complete TikTok content with AI — scripts, thumbnails, and more",
    ctaLink: "/tools",
  },

  "background-remover": {
    slug: "background-remover",
    title: "Free AI Background Remover — Remove Image Backgrounds Instantly | Creatop",
    description:
      "Remove image backgrounds with AI in one click. No signup needed. Supports transparent, white, or custom color backgrounds. Perfect for TikTok Shop product photos. Free tool.",
    keywords: [
      "background remover",
      "remove image background",
      "ai background remover free",
      "transparent background maker",
      "product photo background remover",
      "remove background online",
      "tiktok shop product image editor",
    ],
    h1: "Free AI Background Remover",
    intro:
      "Remove image backgrounds instantly with AI — one click, no signup, no data uploaded to any server. The entire process runs in your browser for maximum privacy and speed. Perfect for TikTok Shop product photos, creator profile pictures, and social media content. Supports PNG, JPG, and WebP files up to 50MB. Replace the removed background with any solid color or keep the transparent PNG.",
    howToSteps: [
      { name: "Upload your image", text: "Drag and drop or click to upload a PNG, JPEG, or WebP image (up to 4096x4096 pixels)." },
      { name: "Wait for AI processing", text: "The ONNX neural network runs in your browser to detect and separate the subject from the background." },
      { name: "Choose a background", text: "Select transparent, white, or a custom color as your new background." },
      { name: "Download the result", text: "Save your image with the new background as a high-quality PNG file." },
    ],
    tips: [
      { title: "Use high-contrast images", text: "Photos where the subject clearly contrasts with the background produce the cleanest cutouts." },
      { title: "Perfect for product photos", text: "TikTok Shop requires clean white backgrounds. Remove the original background and set it to white in one step." },
      { title: "Batch process in sequence", text: "Process multiple product photos one after another — the AI model stays loaded in memory for faster results." },
    ],
    faqs: [
      {
        question: "How does the AI background remover work?",
        answer:
          "Our tool uses an ONNX neural network that runs directly in your browser. It analyzes the image, detects the subject, and removes the background — all without uploading to any server.",
      },
      {
        question: "Is my image data safe?",
        answer:
          "Yes, all processing happens locally in your browser. Your images are never uploaded to our servers, ensuring complete privacy and data security.",
      },
      {
        question: "What image formats are supported?",
        answer:
          "The tool supports PNG, JPEG, and WebP images. Output is in PNG format to support transparent backgrounds. Maximum recommended size is 4096x4096 pixels.",
      },
    ],
    relatedTools: ["image-compressor", "watermark-remover", "thumbnail-maker"],
    ctaText: "Create professional TikTok Shop product content with Creatop's AI tools",
    ctaLink: "/tools",
  },

  "image-compressor": {
    slug: "image-compressor",
    title: "Free Image Compressor — Reduce File Size Without Quality Loss | Creatop",
    description:
      "Compress images up to 90% smaller with minimal quality loss. Supports JPEG, PNG, WebP. Batch compression with EXIF auto-correction. Free online tool, no signup.",
    keywords: [
      "image compressor",
      "compress image online",
      "reduce image file size",
      "image optimizer free",
      "jpeg compressor",
      "png compressor",
      "bulk image compression",
    ],
    h1: "Free Image Compressor",
    intro:
      "Compress your images up to 90% smaller without visible quality loss — entirely in your browser, no upload needed. Perfect for optimizing TikTok Shop product listing images, social media posts, and website content where file size directly affects loading speed. TikTok Shop recommends product images under 500KB. Drag in your photo and download the optimized version in seconds.",
    howToSteps: [
      { name: "Upload images", text: "Drag and drop one or multiple images (JPEG, PNG, WebP) into the compressor." },
      { name: "Adjust quality", text: "Use the quality slider to balance file size and image quality. Default setting works well for most use cases." },
      { name: "Preview results", text: "Compare the original and compressed images side by side to verify the quality is acceptable." },
      { name: "Download compressed files", text: "Save individual images or download all compressed files at once." },
    ],
    tips: [
      { title: "80% quality is the sweet spot", text: "For JPEG images, 80% quality typically reduces file size by 60-70% with virtually no visible difference." },
      { title: "Use WebP for web", text: "WebP format offers 25-35% better compression than JPEG at the same quality. Great for website images." },
      { title: "Compress before uploading", text: "Always compress product images before uploading to TikTok Shop — faster loading means better buyer experience." },
    ],
    faqs: [
      {
        question: "How much can I compress an image?",
        answer:
          "Most images can be compressed 60-90% smaller with no visible quality loss. Our tool uses smart compression that preserves visual quality while dramatically reducing file size.",
      },
      {
        question: "Does compression affect image quality?",
        answer:
          "Our tool uses advanced algorithms to minimize quality loss. At the default setting, most people cannot tell the difference between the original and compressed image.",
      },
      {
        question: "Can I compress multiple images at once?",
        answer:
          "Yes, our batch compression feature lets you compress multiple images simultaneously. Each image is processed in a Web Worker thread for optimal performance.",
      },
    ],
    relatedTools: ["background-remover", "thumbnail-maker", "watermark-remover"],
    ctaText: "Optimize your entire TikTok content workflow with Creatop",
    ctaLink: "/tools",
  },

  "watermark-remover": {
    slug: "watermark-remover",
    title: "Free Watermark Remover — Remove Watermarks from Images Online | Creatop",
    description:
      "Remove watermarks from images using AI-powered inpainting. Select watermark area with brush or rectangle tool. Multi-pass processing for clean results. Free tool.",
    keywords: [
      "watermark remover",
      "remove watermark from image",
      "watermark remover online free",
      "photo watermark remover",
      "image watermark eraser",
      "inpainting tool",
      "remove text from image",
    ],
    h1: "Free Watermark Remover",
    intro:
      "Remove watermarks from your own images using advanced AI multi-pass inpainting that reconstructs the underlying content. Select the watermark area with a brush or rectangle tool and let the AI fill it naturally. Perfect for cleaning up branded screenshots, reclaiming your own product photos, or removing text overlays before repurposing content. Runs entirely in your browser — no account needed.",
    howToSteps: [
      { name: "Upload your image", text: "Upload the image containing the watermark you want to remove." },
      { name: "Select the watermark area", text: "Use the brush or rectangle tool to mark the watermark region you want to erase." },
      { name: "Run the removal", text: "Click remove and the multi-pass inpainting algorithm reconstructs the area using surrounding pixels." },
      { name: "Download the clean image", text: "Preview the result and download the watermark-free image in PNG format." },
    ],
    tips: [
      { title: "Mark slightly larger than the watermark", text: "Include a small margin around the watermark for cleaner blending with the surrounding area." },
      { title: "Works best on simple backgrounds", text: "Watermarks over gradients or solid colors produce the cleanest results. Complex textures may need touch-ups." },
      { title: "Use for your own images only", text: "This tool is intended for removing watermarks from your own photos or stock images you've licensed." },
    ],
    faqs: [
      {
        question: "How does the watermark remover work?",
        answer:
          "Our tool uses multi-pass inpainting with increasing radius (6px, 12px, 18px) to reconstruct the area under the watermark using surrounding pixel data for natural results.",
      },
      {
        question: "Can I remove any type of watermark?",
        answer:
          "The tool works best with semi-transparent or small text watermarks. Large, opaque watermarks covering significant portions of the image may have visible artifacts after removal.",
      },
      {
        question: "Is it legal to remove watermarks?",
        answer:
          "Only remove watermarks from images you own or have permission to edit. Removing watermarks from copyrighted images without permission may violate copyright laws.",
      },
    ],
    relatedTools: ["background-remover", "image-compressor", "thumbnail-maker"],
    ctaText: "Edit and create TikTok content faster with Creatop's AI suite",
    ctaLink: "/tools",
  },

  "color-palette-generator": {
    slug: "color-palette-generator",
    title: "Free Color Palette Generator from Image — Extract Brand Colors | Creatop",
    description:
      "Extract color palettes from any image using K-means++ AI clustering. Get 4-10 dominant colors with hex codes. Perfect for brand consistency and TikTok content design. Free tool.",
    keywords: [
      "color palette generator",
      "extract colors from image",
      "image color picker",
      "color palette from photo",
      "brand color extractor",
      "hex color from image",
      "color scheme generator",
    ],
    h1: "Free Color Palette Generator from Image",
    intro:
      "Extract beautiful color palettes from any image using AI-powered K-means++ clustering. Upload a product photo, lifestyle image, or brand kit to instantly get the dominant hex color codes. Perfect for maintaining visual consistency across your TikTok Shop store, video thumbnails, and social media posts. Copy any hex code with one click — no design software required.",
    howToSteps: [
      { name: "Upload an image", text: "Upload any photo, screenshot, or design file to extract its color palette." },
      { name: "Set the number of colors", text: "Choose how many dominant colors to extract — 4, 6, 8, or 10 colors." },
      { name: "View extracted colors", text: "See the AI-extracted palette with hex codes and the dominant color highlighted." },
      { name: "Copy hex codes", text: "Click any color to copy its hex code, ready to use in your designs or CSS." },
    ],
    tips: [
      { title: "Use product photos for brand colors", text: "Extract colors from your best-performing TikTok thumbnails to create a consistent brand palette." },
      { title: "Start with 6 colors", text: "6 colors gives a good balance between detail and usability for most brand guidelines." },
      { title: "Create a brand style guide", text: "Save your extracted palette and use it across all your TikTok content, graphics, and product photos." },
    ],
    faqs: [
      {
        question: "How does the color extraction work?",
        answer:
          "Our tool uses K-means++ clustering, an advanced algorithm that intelligently groups similar pixels to find the most representative colors in your image — more accurate than simple averaging.",
      },
      {
        question: "How many colors can I extract?",
        answer:
          "You can extract 4, 6, 8, or 10 colors from any image. The dominant color is highlighted with a special indicator so you know which color is most prominent.",
      },
      {
        question: "Can I copy the color codes?",
        answer:
          "Yes, each color comes with a hex code that you can copy with one click. Use these colors in your design tools, CSS, or brand guidelines.",
      },
    ],
    relatedTools: ["thumbnail-maker", "background-remover", "image-compressor"],
    ctaText: "Create on-brand TikTok content with Creatop's AI tools",
    ctaLink: "/tools",
  },

  "video-to-gif": {
    slug: "video-to-gif",
    title: "Free Video to GIF Converter — Convert MP4 to GIF Online | Creatop",
    description:
      "Convert videos to high-quality GIFs with Floyd-Steinberg dithering. Trim start/end, adjust FPS and size. Cross-frame palette optimization for smooth results. Free tool.",
    keywords: [
      "video to gif converter",
      "mp4 to gif",
      "convert video to gif online",
      "gif maker from video",
      "video gif converter free",
      "create gif from video",
      "tiktok video to gif",
    ],
    h1: "Free Video to GIF Converter",
    intro:
      "Convert your videos to high-quality GIFs with advanced Floyd-Steinberg dithering and color optimization — entirely in your browser with no file upload required. Trim to the perfect loop, resize dimensions, and adjust frame rate for smooth playback. Ideal for product demo loops, reaction GIFs, and shareable short clips for TikTok, Instagram Stories, and messaging apps.",
    howToSteps: [
      { name: "Upload your video", text: "Select an MP4, WebM, or MOV video file from your device." },
      { name: "Trim the clip", text: "Set start and end times to select the exact portion you want to convert to GIF." },
      { name: "Adjust settings", text: "Customize dimensions, frame rate (FPS), and quality level for the output GIF." },
      { name: "Convert and download", text: "Click convert and download the finished GIF with Floyd-Steinberg dithering for smooth colors." },
    ],
    tips: [
      { title: "Keep GIFs under 5 seconds", text: "Shorter GIFs loop better and have smaller file sizes — perfect for social media reactions and previews." },
      { title: "10-15 FPS is plenty", text: "Higher FPS increases file size dramatically. 12 FPS looks smooth enough for most use cases." },
      { title: "Resize before converting", text: "A 480px wide GIF is usually sufficient for web use and keeps file size under 5MB." },
    ],
    faqs: [
      {
        question: "What video formats can I convert to GIF?",
        answer:
          "Our tool supports MP4, WebM, and MOV video formats. Simply upload your video and customize the GIF settings before converting.",
      },
      {
        question: "What is Floyd-Steinberg dithering?",
        answer:
          "Floyd-Steinberg dithering is an error-diffusion algorithm that creates smoother color transitions in GIFs. It reduces the banding effect that occurs when reducing from millions of colors to 256.",
      },
      {
        question: "How can I make my GIF file smaller?",
        answer:
          "Reduce the dimensions, lower the frame rate (10-15 FPS is usually fine), and trim the duration. Our global palette optimization also helps reduce file size while maintaining quality.",
      },
    ],
    relatedTools: ["thumbnail-maker", "image-compressor", "color-palette-generator"],
    ctaText: "Create viral TikTok content with Creatop's AI video tools",
    ctaLink: "/tools/video-analyzer",
  },
};

/**
 * Mapping: free tool slug → relevant blog/guide articles for internal linking.
 * Each entry has a title (anchor text) and href (article path).
 */
export const TOOL_RELATED_ARTICLES: Record<string, { title: string; href: string }[]> = {
  "hashtag-generator": [
    { title: "Best TikTok Hooks for Product Videos in 2026", href: "/blog/best-tiktok-hooks-for-product-videos-in-2026" },
    { title: "How to Write TikTok Shop Scripts That Convert", href: "/blog/how-to-write-tiktok-shop-scripts-that-convert-in-2026" },
    { title: "30 UGC Hook Lines for Product Ads", href: "/examples/30-ugc-hook-lines-for-problem-solution-product-ads" },
  ],
  "best-time-to-post": [
    { title: "The 7-Day TikTok Creative Sprint for Launching a New Product", href: "/guides/the-7-day-tiktok-creative-sprint-for-launching-a-new-product" },
    { title: "Creative Fatigue Playbook: What to Change First", href: "/blog/creative-fatigue-playbook-what-to-change-first-in-a-dying-tiktok-ad" },
    { title: "CTA Timing in Short-Form Ads", href: "/blog/cta-timing-in-short-form-ads-when-to-ask-for-the-click" },
  ],
  "engagement-calculator": [
    { title: "Retention-First Script Editing", href: "/blog/retention-first-script-editing-how-to-cut-dead-air-from-product-videos" },
    { title: "TikTok Shop Creator Performance Scorecard", href: "/blog/tiktok-shop-creator-performance-scorecard-for-affiliate-programs" },
    { title: "UGC Ad Testing Matrix: 20 Angles from One Product", href: "/guides/ugc-ad-testing-matrix-how-to-generate-20-angles-from-one-product" },
  ],
  "character-counter": [
    { title: "How to Write TikTok Shop Scripts That Convert", href: "/blog/how-to-write-tiktok-shop-scripts-that-convert-in-2026" },
    { title: "TikTok Shop Script Template for Sellers & Creators", href: "/templates/tiktok-shop-script-template-for-sellers-creators-and-ugc-teams" },
    { title: "TikTok Shop Script QA Checklist", href: "/guides/tiktok-shop-script-qa-checklist-before-you-send-a-brief-to-a-creator" },
  ],
  "script-timer": [
    { title: "The First Three Seconds Framework", href: "/guides/the-first-three-seconds-framework-for-tiktok-shop-creative-teams" },
    { title: "Retention-First Script Editing", href: "/blog/retention-first-script-editing-how-to-cut-dead-air-from-product-videos" },
    { title: "CTA Timing in Short-Form Ads", href: "/blog/cta-timing-in-short-form-ads-when-to-ask-for-the-click" },
  ],
  "banned-words-checker": [
    { title: "TikTok Shop Policy Changes: How to Adapt Content Strategy", href: "/blog/tiktok-shop-policy-changes-how-sellers-should-adapt-content-strategy" },
    { title: "TikTok Shop Script QA Checklist", href: "/guides/tiktok-shop-script-qa-checklist-before-you-send-a-brief-to-a-creator" },
    { title: "Spark Ads Script Strategy", href: "/blog/spark-ads-script-strategy-how-to-write-native-ads-that-still-sell" },
  ],
  "username-generator": [
    { title: "How to Build a TikTok Shop Content System", href: "/blog/how-to-build-a-tiktok-shop-content-system-instead-of-chasing-viral-videos" },
    { title: "Creator Whitelisting Playbook", href: "/guides/creator-whitelisting-playbook-briefs-scripts-and-approval-loops" },
  ],
  "utm-builder": [
    { title: "UGC Ad Testing Matrix: 20 Angles from One Product", href: "/guides/ugc-ad-testing-matrix-how-to-generate-20-angles-from-one-product" },
    { title: "TikTok Shop US Data Breakdown", href: "/blog/tiktok-shop-us-data-breakdown-what-winning-sellers-are-doing-differently" },
    { title: "TikTok Shop Creator Performance Scorecard", href: "/blog/tiktok-shop-creator-performance-scorecard-for-affiliate-programs" },
  ],
  "background-remover": [
    { title: "Best TikTok Product Video Examples for E-Commerce", href: "/examples/best-tiktok-product-video-examples-for-ecommerce-conversion" },
    { title: "Product Demo Scripts for Hard-to-Make-Exciting Products", href: "/blog/product-demo-scripts-for-functional-products-that-are-hard-to-make-exciting" },
    { title: "TikTok Shop Script Examples for Beauty, Home & Pet", href: "/examples/tiktok-shop-script-examples-for-beauty-home-and-pet-products" },
  ],
  "image-compressor": [
    { title: "How to Turn a Product Page into a TikTok Script", href: "/blog/how-to-turn-a-product-page-into-a-tiktok-shop-script-in-15-minutes" },
    { title: "The PDP-to-Video Messaging Matchbook", href: "/guides/the-pdp-to-video-messaging-matchbook-for-tiktok-shop-teams" },
  ],
  "thumbnail-maker": [
    { title: "Best TikTok Hooks for Product Videos in 2026", href: "/blog/best-tiktok-hooks-for-product-videos-in-2026" },
    { title: "The First Three Seconds Framework", href: "/guides/the-first-three-seconds-framework-for-tiktok-shop-creative-teams" },
    { title: "Creative Fatigue Playbook: What to Change First", href: "/blog/creative-fatigue-playbook-what-to-change-first-in-a-dying-tiktok-ad" },
  ],
  "watermark-remover": [
    { title: "UGC Brief vs UGC Script: What Brands Separate", href: "/blog/ugc-brief-vs-ugc-script-what-high-performing-brands-separate-in-2026" },
    { title: "How In-House Teams Scale Creator-Led Ads", href: "/guides/how-in-house-teams-can-scale-creator-led-ads-without-creative-chaos" },
  ],
  "color-palette-generator": [
    { title: "TikTok Shop Creator Brief Template", href: "/templates/tiktok-shop-creator-brief-template-for-faster-ugc-production" },
    { title: "How to Build a Winning Script Library", href: "/guides/how-to-build-a-winning-script-library-from-past-ad-performance" },
  ],
  "video-to-gif": [
    { title: "Before-After-Bridge Scripts for Conversion", href: "/examples/before-after-bridge-scripts-for-short-form-conversion" },
    { title: "Best TikTok Product Video Examples", href: "/examples/best-tiktok-product-video-examples-for-ecommerce-conversion" },
    { title: "TikTok Shop Comparison Video Script Examples", href: "/examples/tiktok-shop-comparison-video-script-examples-that-still-convert" },
  ],
};

/** Ordered list for the free tools index page and sitemap */
export const FREE_TOOLS_LIST = [
  "background-remover",
  "image-compressor",
  "watermark-remover",
  "thumbnail-maker",
  "color-palette-generator",
  "video-to-gif",
  "character-counter",
  "hashtag-generator",
  "username-generator",
  "best-time-to-post",
  "engagement-calculator",
  "script-timer",
  "utm-builder",
  "banned-words-checker",
] as const;

/** Map slug → component file name for lazy imports */
export const SLUG_TO_COMPONENT: Record<string, string> = {
  "background-remover": "BackgroundRemover",
  "image-compressor": "ImageCompressor",
  "watermark-remover": "WatermarkRemover",
  "thumbnail-maker": "ThumbnailMaker",
  "color-palette-generator": "ColorPaletteGenerator",
  "video-to-gif": "VideoToGif",
  "character-counter": "CharacterCounter",
  "hashtag-generator": "HashtagGenerator",
  "username-generator": "UsernameGenerator",
  "best-time-to-post": "BestTimeToPost",
  "engagement-calculator": "EngagementCalculator",
  "script-timer": "ScriptTimer",
  "utm-builder": "UtmBuilder",
  "banned-words-checker": "BannedWordsBasicChecker",
  "video-download": "VideoDownload",
  "audio-extract": "AudioExtract",
};

// --- Video Download + Audio Extract SEO (appended) ---
FREE_TOOLS_SEO["video-download"] = {
  slug: "video-download",
  title: "Free TikTok Video Downloader — No Watermark, HD MP4 | Creatop",
  description:
    "Download TikTok videos without watermark in HD MP4. Paste the share link and save up to 5 videos free per day — no signup, no app, works on any device.",
  keywords: [
    "tiktok video downloader",
    "tiktok downloader no watermark",
    "download tiktok video hd",
    "free tiktok video download",
    "save tiktok video mp4",
    "tiktok download online",
  ],
  h1: "Free TikTok Video Downloader",
  intro:
    "Save any TikTok video without the watermark in full HD MP4. Paste the share link and download instantly — up to 5 free videos per day, no signup or app required. Works on desktop, iPhone, and Android. Perfect for creators saving references, brands archiving UGC, and marketers collecting competitive examples.",
  howToSteps: [
    { name: "Copy the TikTok link", text: "Open the TikTok video, tap Share, then Copy Link." },
    { name: "Paste into the downloader", text: "Paste the share URL into the input box above." },
    { name: "Click Download Video", text: "The tool fetches the watermark-free MP4 and starts the download automatically." },
    { name: "Save to your device", text: "The HD MP4 saves straight to your device — ready to edit or archive." },
  ],
  tips: [
    { title: "5 free downloads per day", text: "Every account gets 5 no-watermark downloads per day. The counter resets at midnight your local time." },
    { title: "HD quality by default", text: "We pull the highest-quality source available — usually 1080p MP4 — so you can re-edit or repurpose." },
    { title: "Public videos only", text: "Private or region-locked videos cannot be fetched. Make sure the link is publicly accessible." },
  ],
  faqs: [
    {
      question: "Is downloading TikTok videos without watermark legal?",
      answer:
        "Downloading for personal use, reference, or fair-use review is generally fine. Always credit the original creator and do not re-upload copyrighted content as your own.",
    },
    {
      question: "How many videos can I download for free?",
      answer:
        "You can download up to 5 TikTok videos per day for free. The daily limit resets at midnight local time — no signup required.",
    },
    {
      question: "Does it work on iPhone and Android?",
      answer:
        "Yes. The downloader runs in any modern browser on desktop, iPhone, and Android. No app install needed.",
    },
  ],
  relatedTools: ["watermark-remover", "video-to-gif", "background-remover"],
  ctaText: "Need unlimited downloads plus AI analysis? Upgrade to Creatop Pro",
  ctaLink: "/tools/video-analyzer",
};

FREE_TOOLS_SEO["audio-extract"] = {
  slug: "audio-extract",
  title: "Free TikTok Audio Extractor — Extract MP3/WAV from Any Video | Creatop",
  description:
    "Extract audio from any TikTok video as a high-quality WAV file. Unlimited, free, no signup. Paste the link and grab the soundtrack, voiceover, or trending audio in seconds.",
  keywords: [
    "tiktok audio extractor",
    "extract audio from tiktok",
    "tiktok to mp3",
    "tiktok sound download",
    "tiktok audio download free",
    "convert tiktok to wav",
  ],
  h1: "Free TikTok Audio Extractor",
  intro:
    "Pull the audio out of any TikTok video and save it as a high-quality WAV file — unlimited and always free. Great for grabbing trending sounds, saving a voiceover for reference, or building a sound library for your next edit. Paste the share link and the file downloads directly to your device. No signup, no credits, no watermark.",
  howToSteps: [
    { name: "Copy the TikTok link", text: "Open the TikTok video, tap Share, then Copy Link." },
    { name: "Paste into the extractor", text: "Paste the share URL into the input box above." },
    { name: "Click Extract Audio", text: "The tool fetches the video, strips the audio track, and saves it as WAV." },
    { name: "Save the WAV file", text: "The audio file downloads directly — ready to import into your editor." },
  ],
  tips: [
    { title: "Unlimited extractions", text: "Unlike the video downloader, audio extraction has no daily cap — use it as much as you need." },
    { title: "WAV preserves quality", text: "We export as WAV (not MP3) so you keep the original fidelity for editing." },
    { title: "Credit trending sounds", text: "If you're reusing a trending sound, credit the original creator and check TikTok's sound licensing." },
  ],
  faqs: [
    {
      question: "Is extracting TikTok audio free?",
      answer:
        "Yes. Audio extraction is 100% free and unlimited — no signup, no credits, no daily cap. You can extract as many clips as you need.",
    },
    {
      question: "What format does the extracted audio use?",
      answer:
        "The tool exports as WAV, which preserves the original audio quality and is widely supported by editing tools like Premiere, Final Cut, and DaVinci Resolve.",
    },
    {
      question: "Can I extract audio from any TikTok video?",
      answer:
        "Any publicly accessible TikTok video works. Private or region-locked videos cannot be processed. Always respect copyright when reusing extracted audio.",
    },
  ],
  relatedTools: ["video-download", "script-timer", "character-counter"],
  ctaText: "Need AI-powered script generation from any video? Try Creatop's Video Analyzer",
  ctaLink: "/tools/video-analyzer",
};

import { FREE_TOOLS_SEO_ZH } from "./freeToolsSEO.zh";

const FREE_TOOLS_SEO_I18N: Record<string, Record<string, FreeToolSEOConfig>> = {
  "zh-CN": FREE_TOOLS_SEO_ZH,
};

export const getFreeToolSEO = (slug: string, lang?: string): FreeToolSEOConfig | undefined => {
  if (lang && FREE_TOOLS_SEO_I18N[lang]?.[slug]) {
    return FREE_TOOLS_SEO_I18N[lang][slug];
  }
  return FREE_TOOLS_SEO[slug];
};
