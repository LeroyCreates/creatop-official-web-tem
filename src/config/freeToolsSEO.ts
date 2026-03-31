/**
 * SEO configuration for all free tools.
 * Each tool has targeted long-tail keywords, unique meta descriptions,
 * Schema.org structured data config, and FAQ content for rich snippets.
 */

export interface FreeToolFAQ {
  question: string;
  answer: string;
}

export interface FreeToolSEOConfig {
  slug: string;
  title: string;
  description: string;
  keywords: string[];
  h1: string;
  /** Short intro paragraph shown below H1 for on-page SEO */
  intro: string;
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
      "Check character limits for TikTok captions, bios, Instagram posts, YouTube titles, and more. Paste your text and instantly see if it fits within platform limits.",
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
      "Find the best hashtags for your TikTok niche. Get trending, growing, and long-tail hashtag suggestions to maximize your video reach and discoverability.",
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
      "Create unique, memorable TikTok usernames that match your brand. Enter your niche and style to get instant username ideas that stand out.",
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
      "Maximize your TikTok engagement with data-driven posting times. Select your timezone to see the optimal times and days to publish your videos.",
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
      "Measure your TikTok performance with our free engagement rate calculator. Compare your results against industry benchmarks and find areas to improve.",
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
      "Plan your TikTok video length perfectly. Paste your script to see estimated duration at different speaking speeds. Ideal for 15-second, 30-second, and 60-second videos.",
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
      "Create UTM tracking links to measure your TikTok campaign performance in Google Analytics. Pre-built templates for TikTok Shop, ads, and organic content.",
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
      "Scan your TikTok scripts and captions for words that could trigger content suppression or shadowban. Protect your reach before you post.",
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
      "Design scroll-stopping TikTok video covers in seconds. Add text, adjust brightness, apply blur effects, and export at perfect dimensions — no design skills required.",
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
      "Remove image backgrounds instantly with AI. Perfect for TikTok Shop product photos, profile pictures, and social media content. One click, no signup, runs entirely in your browser.",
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
      "Compress your images up to 90% smaller without visible quality loss. Perfect for optimizing TikTok Shop product images, social media posts, and web content.",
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
      "Remove watermarks from images with advanced multi-pass inpainting. Select the watermark area using brush or rectangle tools, and let AI reconstruct the original image.",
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
      "Extract beautiful color palettes from any image using AI-powered K-means++ clustering. Get hex codes for dominant colors to maintain brand consistency across your content.",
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
      "Convert your videos to high-quality GIFs with advanced dithering and color optimization. Trim, resize, and adjust frame rate — all in your browser, no upload needed.",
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
};
