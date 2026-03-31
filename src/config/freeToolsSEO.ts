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
      "Check character limits for TikTok captions, bios, Instagram posts, YouTube titles, and more. Paste your text and instantly see if it fits within platform limits.",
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
      "Find the best hashtags for your TikTok niche. Get trending, growing, and long-tail hashtag suggestions to maximize your video reach and discoverability.",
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
      "Create unique, memorable TikTok usernames that match your brand. Enter your niche and style to get instant username ideas that stand out.",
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
      "tiktok engagement time",
      "optimal posting times tiktok",
      "tiktok best times by timezone",
      "maximize tiktok engagement",
    ],
    h1: "Best Time to Post on TikTok for Maximum Engagement",
    intro:
      "Discover the best times to post on TikTok based on your audience's timezone and activity patterns. Data-driven posting schedules to maximize views and engagement.",
    howToSteps: [
      { name: "Select your timezone", text: "Choose your content creator timezone (or where your main audience is located)." },
      { name: "Choose content type", text: "Specify your content category (dance, education, comedy, fitness, etc.) for more accurate recommendations." },
      { name: "View peak engagement times", text: "Review the peak posting times for your niche, sorted by day of week and time of day." },
      { name: "Schedule your posts", text: "Use TikTok's scheduling feature or third-party tools to post at the optimal times automatically." },
    ],
    tips: [
      { title: "Post 3-5 times per week consistently", text: "Regular posting teaches the algorithm when to expect new content from you, boosting reach." },
      { title: "Peak hours vary by niche", text: "Fitness creators peak at 6-9am, comedy peaks at 7-9pm. Test to find YOUR audience's best times." },
      { title: "Test different posting times", text: "Use TikTok Analytics to track which posting times generate the most views and engagement for YOUR audience." },
    ],
    faqs: [
      {
        question: "What is the best time to post on TikTok?",
        answer:
          "Peak times are typically 6-9am, 12-1pm, and 7-11pm. However, the best time depends on your niche, audience location, and audience demographics.",
      },
      {
        question: "Does posting time really affect TikTok engagement?",
        answer:
          "Yes, posting when your specific audience is active increases the chances of early engagement, which signals to the algorithm that your content is quality.",
      },
      {
        question: "Should I post at the same time every day?",
        answer:
          "Consistency helps, but quality matters more. Post consistently when your audience is active, but prioritize quality over meeting a specific schedule.",
      },
    ],
    relatedTools: ["engagement-calculator", "hashtag-generator", "character-counter"],
    ctaText: "Automate your entire TikTok posting schedule with Creatop's AI content planner",
    ctaLink: "/tools/content-planner",
  },

  "engagement-calculator": {
    slug: "engagement-calculator",
    title: "Free TikTok Engagement Rate Calculator — Check Video Performance | Creatop",
    description:
      "Calculate your TikTok engagement rate instantly. Enter views and likes to measure video performance and compare against industry benchmarks. Free, instant calculator.",
    keywords: [
      "tiktok engagement rate calculator",
      "engagement rate formula tiktok",
      "how to calculate engagement rate",
      "tiktok video performance",
      "engagement benchmark tiktok",
      "tiktok metrics calculator",
      "free engagement calculator",
    ],
    h1: "TikTok Engagement Rate Calculator",
    intro:
      "Measure your TikTok video performance. Calculate engagement rate and compare your metrics against industry benchmarks to identify improvement opportunities.",
    howToSteps: [
      { name: "Enter view count", text: "Input the total number of views your TikTok video received." },
      { name: "Enter engagement metrics", text: "Add the number of likes, comments, shares, and saves your video got." },
      { name: "View your engagement rate", text: "The calculator instantly shows your engagement rate as a percentage and compares it to industry averages." },
      { name: "Analyze the results", text: "Review insights on what's working (high comments = discussion-worthy, shares = viral potential)." },
    ],
    tips: [
      { title: "Average TikTok engagement is 5-8%", text: "If you're at 10%+, you're crushing it. Focus on content that drives comments and shares, not just likes." },
      { title: "Comments signal quality more than likes", text: "Videos with high comment rates get promoted more by the algorithm because comments increase watch time." },
      { title: "Track engagement trends over time", text: "Compare recent videos to your past content to identify topics and formats that resonate most with your audience." },
    ],
    faqs: [
      {
        question: "What is a good engagement rate on TikTok?",
        answer:
          "A good TikTok engagement rate is 5-8%. Rates above 10% are excellent. Higher engagement rates signal to TikTok's algorithm that your content is resonating.",
      },
      {
        question: "How is TikTok engagement rate calculated?",
        answer:
          "Engagement rate = (Likes + Comments + Shares + Saves) / Views x 100. This shows what percentage of viewers interacted with your content.",
      },
      {
        question: "Why does my engagement rate fluctuate?",
        answer:
          "Engagement varies based on content quality, posting time, use of trending sounds, niche saturation, and audience activity. Consistency and quality improve stability.",
      },
    ],
    relatedTools: ["best-time-to-post", "hashtag-generator", "content-hooks"],
    ctaText: "Get AI insights on how to improve your TikTok engagement",
    ctaLink: "/tools/analytics",
  },

  "trending-sounds": {
    slug: "trending-sounds",
    title: "Free TikTok Trending Sounds Finder — Discover Top Audio | Creatop",
    description:
      "Find trending TikTok sounds, discover viral audio, and get recommendations by niche. Real-time trending sounds list for fitness, comedy, dance, beauty & more. Free tool.",
    keywords: [
      "trending tiktok sounds",
      "tiktok sounds trending",
      "viral tiktok sounds",
      "tiktok audio finder",
      "top trending sounds on tiktok",
      "tiktok music trends",
      "popular tiktok sounds 2026",
    ],
    h1: "Find Trending TikTok Sounds & Audio",
    intro:
      "Discover the hottest trending sounds on TikTok. Get real-time recommendations filtered by niche, and use trending audio to boost your video visibility and engagement.",
    howToSteps: [
      { name: "Select your niche", text: "Choose your content category (dance, fitness, beauty, comedy) to see trending sounds in your niche." },
      { name: "Browse trending sounds", text: "View a curated list of currently trending TikTok sounds ranked by usage and growth rate." },
      { name: "Preview the audio", text: "Click to listen to short previews of each trending sound before using it in your video." },
      { name: "Use in your videos", text: "Click 'Use Sound' to add the trending audio to your TikTok video for instant relevance boost." },
    ],
    tips: [
      { title: "Use trending sounds within 3-7 days of release", text: "Sounds peak in trending power shortly after they go viral. Jump on them quickly for maximum algorithm boost." },
      { title: "Combine trending sounds with trending visuals", text: "Pair trending audio with trending challenges, filters, or effects for a triple algorithm boost." },
      { title: "Region-specific sounds matter", text: "Some sounds trend in specific regions. Use location-based sounds for local audience growth." },
    ],
    faqs: [
      {
        question: "Do trending sounds really increase TikTok engagement?",
        answer:
          "Yes, significantly. The TikTok algorithm favors videos using trending sounds because they signal relevance. Trending sound videos get 3-5x more engagement than non-trending audio.",
      },
      {
        question: "Where can I find trending TikTok sounds?",
        answer:
          "Use the Discover page, check the For You Page, or use our free tool above. Trending sections update every 6-24 hours based on current usage patterns.",
      },
      {
        question: "Can I use a trending sound that's not in my niche?",
        answer:
          "You can, but it's less effective. The TikTok algorithm is more likely to show your video to people interested in your niche if you use on-brand trending sounds.",
      },
    ],
    relatedTools: ["hashtag-generator", "best-time-to-post", "engagement-calculator"],
    ctaText: "Let AI write hooks that match trending sounds perfectly",
    ctaLink: "/tools/script-generator",
  },

  "caption-ideas": {
    slug: "caption-ideas",
    title: "Free TikTok Caption Ideas Generator — Caption Inspiration | Creatop",
    description:
      "Get creative TikTok caption ideas for any content type. AI-generated caption templates, hooks, and call-to-actions to boost engagement. Free, instant inspiration.",
    keywords: [
      "tiktok caption ideas",
      "tiktok caption examples",
      "creative tiktok captions",
      "tiktok caption generator",
      "engaging tiktok captions",
      "tiktok caption templates",
      "viral tiktok captions",
    ],
    h1: "TikTok Caption Ideas That Drive Engagement",
    intro:
      "Generate hundreds of creative TikTok caption ideas instantly. Get hooks, questions, and CTAs designed to increase engagement, comments, and video shares.",
    howToSteps: [
      { name: "Describe your video", text: "Enter what your TikTok video is about (topic, vibe, message)." },
      { name: "Choose caption style", text: "Select a style: funny, motivational, question-based, storytelling, or CTA-focused." },
      { name: "Generate ideas", text: "Get 10-20 AI-generated caption options with different angles and engagement hooks." },
      { name: "Copy and customize", text: "Copy your favorite caption and customize it with hashtags, emojis, or personal touches before posting." },
    ],
    tips: [
      { title: "Start with a hook in the first line", text: "The first 1-2 lines are crucial. Start with 'Wait for the end' or a question to stop the scroll." },
      { title: "Ask questions to drive comments", text: "Questions in captions generate 2-3x more comments. Use 'Would you...?', 'Do you agree...?', 'What would you do...?' formats." },
      { title: "Use line breaks for readability", text: "Break captions into short lines. Long block text gets ignored. Each line should deliver one idea." },
    ],
    faqs: [
      {
        question: "What makes a good TikTok caption?",
        answer:
          "A good TikTok caption hooks viewers in the first line, relates to the video, uses strategic line breaks, includes relevant hashtags, and often ends with a question or CTA.",
      },
      {
        question: "How long should TikTok captions be?",
        answer:
          "TikTok shows the first ~55 characters before 'More'. Keep your hook under 55 characters and limit total captions to 150 characters for mobile readability.",
      },
      {
        question: "Should I use emojis in TikTok captions?",
        answer:
          "Yes, strategic emojis improve readability and engagement. Use 2-4 relevant emojis per caption, but don't overload. Emojis count as 1-2 characters each.",
      },
    ],
    relatedTools: ["character-counter", "content-hooks", "engagement-calculator"],
    ctaText: "AI-powered captions that convert. Try Creatop's Script Generator",
    ctaLink: "/tools/script-generator",
  },

  "content-hooks": {
    slug: "content-hooks",
    title: "Free TikTok Content Hooks Generator — Stop the Scroll | Creatop",
    description:
      "Generate viral TikTok hooks that stop the scroll. Get proven hook templates for all niches: storytelling, pattern interrupt, curiosity, controversy, proof. Free tool.",
    keywords: [
      "tiktok hooks",
      "viral tiktok hooks",
      "content hooks tiktok",
      "hook generator tiktok",
      "tiktok video hooks",
      "attention grabbing hooks tiktok",
      "tiktok opening lines",
    ],
    h1: "Viral TikTok Hooks That Stop the Scroll",
    intro:
      "Generate proven hooks that stop scrolling and force viewers to watch. Get niche-specific hook templates for storytelling, curiosity, pattern interrupt, and proof-based content.",
    howToSteps: [
      { name: "Select your niche", text: "Choose your content category (fitness, education, entertainment, beauty, business) for targeted hooks." },
      { name: "Choose hook type", text: "Pick a hook strategy: Storytelling, Curiosity, Pattern Interrupt, Controversy, Proof, or Question-based." },
      { name: "Get hook variations", text: "Receive 5-10 unique hook variations ready to use as your TikTok video opening lines." },
      { name: "Test and optimize", text: "Use different hooks across videos and track which ones get the most watch time and completion rate." },
    ],
    tips: [
      { title: "First 3 seconds are critical", text: "TikTok's algorithm tracks if viewers watch past 3 seconds. A strong hook determines everything." },
      { title: "Use visual pattern interrupts", text: "Don't just use words. Pair your hook with a surprising visual, quick cut, or bold text to stop the scroll." },
      { title: "Test hooks with A/B testing", text: "Create the same video with different hooks. TikTok Analytics will show you which hooks work best for your audience." },
    ],
    faqs: [
      {
        question: "What makes a TikTok hook work?",
        answer:
          "Effective hooks create curiosity, emotional connection, or pattern interrupt within the first second. They make viewers think 'I need to see what happens next.'",
      },
      {
        question: "What are the best TikTok hook types?",
        answer:
          "The top hooks are: Curiosity (hidden information), Controversy (polarizing), Proof (before/after), Story (narrative), Question (engagement), and Relatable (validation).",
      },
      {
        question: "Can I use the same hook for multiple videos?",
        answer:
          "You can repeat successful hooks, but vary them slightly. Overusing identical openings may reduce performance as viewers recognize the pattern.",
      },
    ],
    relatedTools: ["caption-ideas", "trending-sounds", "engagement-calculator"],
    ctaText: "Automate hook creation and get AI scripts. Try Creatop's Script Generator",
    ctaLink: "/tools/script-generator",
  },

  "bio-generator": {
    slug: "bio-generator",
    title: "Free TikTok Bio Generator — Optimal Bio Ideas | Creatop",
    description:
      "Create attention-grabbing TikTok bios that convert. Get bio templates, link optimization tips, and CTA ideas. Free generator with instant results.",
    keywords: [
      "tiktok bio generator",
      "tiktok bio ideas",
      "tiktok about me ideas",
      "engaging tiktok bios",
      "tiktok bio template",
      "professional tiktok bio",
      "best tiktok bios",
    ],
    h1: "Optimize Your TikTok Bio for Maximum Impact",
    intro:
      "Craft a compelling TikTok bio that converts followers into fans. Get proven bio templates, emoji combinations, and call-to-action strategies to maximize profile clicks.",
    howToSteps: [
      { name: "Describe yourself/brand", text: "Enter your name, niche, unique value proposition, or what makes you interesting." },
      { name: "Choose a bio style", text: "Select from styles: Niche Authority, Funny, Personal Brand, Business, Motivational, or Minimalist." },
      { name: "Get bio variations", text: "Receive 5-10 unique bio options with strategic emoji placement and CTA language." },
      { name: "Add link and optimize", text: "Choose the best bio, add your Linktree or website link, and enable notifications in your profile." },
    ],
    tips: [
      { title: "Lead with your niche", text: "Users should instantly know what you create. Start with 'Fitness Coach', 'Comedy Creator', or 'Business Tips' rather than vague descriptions." },
      { title: "Use 1-2 strategic emojis", text: "Emojis break up text and add personality. Use them to reinforce your niche (dumbbell = fitness, camera = content creator)." },
      { title: "Add a clear CTA", text: "End with 'Link below' or 'Check my latest video' to direct bio visitors to your website or Linktree." },
    ],
    faqs: [
      {
        question: "What should I put in my TikTok bio?",
        answer:
          "Include: (1) Your niche/role, (2) What you offer, (3) A unique hook or personality trait, (4) A CTA (Link in bio), and (5) 1-2 emojis for visual interest.",
      },
      {
        question: "What is the character limit for TikTok bios?",
        answer:
          "TikTok bios have an 80-character limit for the name field. Make every character count. Keep it short, specific, and keyword-rich for searchability.",
      },
      {
        question: "How do I link an external website to my TikTok bio?",
        answer:
          "Add your link in the Website field in your TikTok profile settings. Users with 10k+ followers can add direct links. Everyone else should use Linktree or similar services.",
      },
    ],
    relatedTools: ["username-generator", "engagement-calculator", "caption-ideas"],
    ctaText: "Create a full conversion-optimized TikTok profile with Creatop",
    ctaLink: "/tools",
  },

  "video-ideas": {
    slug: "video-ideas",
    title: "Free TikTok Video Ideas Generator — Content Ideas by Niche | Creatop",
    description:
      "Generate 100+ TikTok video ideas for your niche instantly. Get proven content formats, trending angles, and posting strategies. Free video idea generator.",
    keywords: [
      "tiktok video ideas",
      "tiktok content ideas",
      "what to post on tiktok",
      "tiktok video ideas by niche",
      "viral tiktok video ideas",
      "tiktok content generator",
      "tiktok video formats",
    ],
    h1: "Unlimited TikTok Video Ideas for Your Niche",
    intro:
      "Never run out of TikTok content ideas. Generate fresh video concepts, formats, and angles tailored to your specific niche and audience.",
    howToSteps: [
      { name: "Select your niche", text: "Choose your content category (fitness, cooking, business, education, entertainment, beauty)." },
      { name: "Pick content type", text: "Select formats: Tutorial, Transformation, Challenge, Storytime, Reaction, Duet, or Trending Sound." },
      { name: "Generate ideas", text: "Receive 10-20 specific, actionable video ideas with hook suggestions and optimal video length." },
      { name: "Plan and shoot", text: "Pick your favorite ideas, plan shooting days, and create a content calendar for consistent posting." },
    ],
    tips: [
      { title: "Mix content types", text: "Don't post the same format every day. Alternate between tutorials, stories, trends, and challenges to keep content fresh." },
      { title: "Plan 2-4 weeks ahead", text: "Batch-shoot content to maintain consistency during busy periods. Pre-planning reduces burnout and improves posting frequency." },
      { title: "Analyze what works", text: "Track which video ideas generate the most watch time, engagement, and shares. Double down on winning formats." },
    ],
    faqs: [
      {
        question: "What types of TikTok videos go viral?",
        answer:
          "Viral content usually combines: trending sounds/effects, relatability, emotional hook, niche relevance, and early engagement. Tutorial and transformation videos have strong viral potential.",
      },
      {
        question: "How often should I post TikTok videos?",
        answer:
          "Post 3-5 times per week minimum for algorithm favor. Daily posting is ideal for growth. Consistency matters more than frequency—stick to a schedule you can maintain.",
      },
      {
        question: "What is the ideal TikTok video length?",
        answer:
          "Sweet spot is 21-34 seconds. Short videos (15-21 sec) work for trends, medium videos (21-60 sec) for tutorials, long videos (60+ sec) for stories. Longer watch time = better algorithm boost.",
      },
    ],
    relatedTools: ["trending-sounds", "content-hooks", "caption-ideas"],
    ctaText: "Generate full TikTok scripts that match your video ideas",
    ctaLink: "/tools/script-generator",
  },

  "collaboration-finder": {
    slug: "collaboration-finder",
    title: "Free TikTok Collaboration Finder — Find Creator Partners | Creatop",
    description:
      "Find TikTok creators to collaborate with in your niche. Filter by follower count, engagement rate, and location. Free collaboration discovery tool.",
    keywords: [
      "tiktok collaboration",
      "find tiktok creators",
      "tiktok duet",
      "tiktok stitch",
      "collab finder tiktok",
      "partnership finder tiktok",
      "find collaborators tiktok",
    ],
    h1: "Find TikTok Creators to Collaborate With",
    intro:
      "Discover and connect with TikTok creators in your niche for duets, stitches, and collaborations. Filter by follower size and engagement to find the perfect creator partner.",
    howToSteps: [
      { name: "Enter your niche", text: "Select your content niche to find creators in the same space." },
      { name: "Filter by size", text: "Choose creator tiers: Micro (10k-100k), Mid-tier (100k-1M), or Macro (1M+) followers." },
      { name: "Browse profiles", text: "See creator profiles with bio, engagement rate, and recent video performance." },
      { name: "Reach out", text: "DM or tag creators you want to collaborate with. Mention specific video ideas for collab potential." },
    ],
    tips: [
      { title: "Collaborate with similar-sized creators", text: "Partner with creators 50% smaller to 2x your size for balanced growth. Avoid huge gaps in follower counts." },
      { title: "Use duets and stitches", text: "Duet/stitch existing creator content for easy collaboration. It's lower friction and often leads to mutual growth." },
      { title: "Create value in collabs", text: "Choose partners whose audiences will benefit from your content. Quality collaborations beat any audience size." },
    ],
    faqs: [
      {
        question: "How do I collaborate on TikTok?",
        answer:
          "Use Duet (record alongside), Stitch (react to), or film together. Duets/Stitches with complementary creators expand reach to both audiences.",
      },
      {
        question: "What creator size should I collaborate with?",
        answer:
          "Best results: partner with creators 50% of your size to 2x your size. Micro to Mid-tier creators typically see fastest mutual growth from collabs.",
      },
      {
        question: "How do I ask a creator to collaborate?",
        answer:
          "DM them with a specific collab idea, mention why your audiences complement each other, and keep it casual. Many creators are open to collaboration for mutual growth.",
      },
    ],
    relatedTools: ["engagement-calculator", "video-ideas", "caption-ideas"],
    ctaText: "Manage all your TikTok collaborations from Creatop",
    ctaLink: "/tools",
  },

  "analytics-summary": {
    slug: "analytics-summary",
    title: "Free TikTok Analytics Summary — Track Your Growth | Creatop",
    description:
      "Track your TikTok channel growth, video performance, and audience insights. Free analytics summary tool with trending metrics and improvement recommendations.",
    keywords: [
      "tiktok analytics",
      "tiktok insights",
      "track tiktok growth",
      "tiktok video analytics",
      "tiktok channel insights",
      "tiktok metrics tracker",
      "tiktok performance analytics",
    ],
    h1: "TikTok Analytics & Performance Tracking",
    intro:
      "Monitor your TikTok channel growth, analyze video performance, and understand your audience. Track key metrics and identify content trends that drive engagement.",
    howToSteps: [
      { name: "Connect your TikTok", text: "Link your TikTok account (1000+ followers unlocks full analytics)." },
      { name: "View key metrics", text: "See total views, followers, engagement rate, top videos, and audience demographics." },
      { name: "Analyze content", text: "Identify which videos, sounds, and posting times generate the most engagement." },
      { name: "Get recommendations", text: "Receive AI-powered insights on how to improve your content strategy and channel growth." },
    ],
    tips: [
      { title: "Check analytics weekly", text: "Weekly reviews help you identify trends quickly and adapt your strategy before losing momentum." },
      { title: "Focus on watch time", text: "TikTok prioritizes watch time over views. Videos with higher average completion rates get better algorithm promotion." },
      { title: "Track audience retention", text: "Use analytics to see if viewers drop off at specific points in your videos. Shorter hooks and stronger pacing fix this." },
    ],
    faqs: [
      {
        question: "When does TikTok show full analytics?",
        answer:
          "TikTok shows basic analytics at 1,000 followers and limited analytics before that. Full analytics (including all metrics) unlock at 1,000+ followers.",
      },
      {
        question: "What TikTok metrics matter most?",
        answer:
          "Priority metrics: (1) Watch time, (2) Engagement rate, (3) Click-through rate on profile, (4) Follower growth rate. Focus on these to grow algorithmically.",
      },
      {
        question: "How often should I check my TikTok analytics?",
        answer:
          "Check daily to track trends, weekly to adjust strategy. Obsessive daily checking isn't necessary, but weekly insights help you refine content direction.",
      },
    ],
    relatedTools: ["engagement-calculator", "best-time-to-post", "video-ideas"],
    ctaText: "Get AI-powered analytics and growth strategies with Creatop Pro",
    ctaLink: "/tools/analytics",
  },

  "audio-text-sync": {
    slug: "audio-text-sync",
    title: "Free TikTok Audio-to-Text Sync — Auto Caption Videos | Creatop",
    description:
      "Auto-sync captions to audio for TikTok videos. Generate keyword-driven text overlays that match your audio perfectly. Free caption sync tool for creators.",
    keywords: [
      "tiktok auto captions",
      "tiktok caption sync",
      "auto subtitle generator",
      "tiktok text overlay",
      "caption maker tiktok",
      "auto caption tool",
      "tiktok subtitle generator",
    ],
    h1: "Auto-Sync Captions to TikTok Audio",
    intro:
      "Automatically generate and sync text overlays to your TikTok video audio. Captions increase engagement, watch time, and accessibility while matching your audio perfectly.",
    howToSteps: [
      { name: "Upload your video", text: "Upload your TikTok video or raw video file." },
      { name: "AI transcribes audio", text: "Our AI automatically transcribes your video's audio into text." },
      { name: "Review & customize", text: "Edit transcript, add keywords, change font style, colors, and animation." },
      { name: "Export and post", text: "Download the captioned video and post directly to TikTok for maximum engagement." },
    ],
    tips: [
      { title: "Captions boost watch time by 30%", text: "Videos with captions get significantly higher completion rates. Mobile viewers often watch without sound." },
      { title: "Use custom font styling", text: "Make text pop with bold colors, emojis, and animated text. Visual interest keeps viewers watching longer." },
      { title: "Emphasize key words", text: "Make important keywords bigger, bolder, or in a different color to emphasize your message." },
    ],
    faqs: [
      {
        question: "Do captions really help TikTok engagement?",
        answer:
          "Yes. Captions increase watch time by 30% because many viewers watch without sound. Plus, captions improve accessibility and help the algorithm index video content.",
      },
      {
        question: "Does TikTok auto-caption videos?",
        answer:
          "TikTok has auto-captions, but they're basic. Using our tool gives you styled, keyword-optimized captions that increase engagement more than standard auto-captions.",
      },
      {
        question: "Can I edit the auto-generated captions?",
        answer:
          "Yes, fully. Edit transcripts, add custom fonts, change colors, adjust timing, and add animated effects. Customize captions to match your brand.",
      },
    ],
    relatedTools: ["character-counter", "caption-ideas", "engagement-calculator"],
    ctaText: "Automate caption generation with Creatop's video editor",
    ctaLink: "/tools/video-editor",
  },

  "banned-words-checker": {
    slug: "banned-words-checker",
    title: "Free TikTok Banned Words Checker — Content Safety Tool | Creatop",
    description:
      "Check your TikTok caption for banned words, shadowban triggers, and community guideline violations. Avoid account issues with this free content safety checker.",
    keywords: [
      "tiktok banned words",
      "tiktok shadowban",
      "banned words on tiktok",
      "tiktok community guidelines",
      "tiktok caption checker",
      "avoid shadowban tiktok",
      "tiktok content policy",
    ],
    h1: "Avoid TikTok Shadowbans & Violations",
    intro:
      "Check your TikTok captions, hashtags, and content for banned words and shadowban triggers. Stay compliant with TikTok's community guidelines and protect your account.",
    howToSteps: [
      { name: "Paste your caption", text: "Enter your TikTok caption, hashtags, and any text from your video." },
      { name: "Scan for issues", text: "Our AI scans for banned words, suspicious patterns, and guideline violations." },
      { name: "Review findings", text: "See flagged words/phrases with explanations of why they might trigger shadowbans." },
      { name: "Edit and resubmit", text: "Edit your caption to remove problematic content, then recheck before posting to TikTok." },
    ],
    tips: [
      { title: "Avoid generic banned words", text: "Common words like some pharmaceutical terms, financial fraud words, and certain political language can trigger shadowbans." },
      { title: "Spacing and misspelling backfire", text: "Trying to evade filters with 'b a d w o r d' or 'badd w0rd' is detected by AI. It can trigger shadowbans faster." },
      { title: "Over-selling can shadowban", text: "Too many links, excessive hashtags (#50+), or hard-selling language flags accounts. Keep it natural and authentic." },
    ],
    faqs: [
      {
        question: "What words get you shadowbanned on TikTok?",
        answer:
          "TikTok doesn't publish a list, but excessive use of: drugs/alcohol, sexual content, violence, hate speech, self-harm, medical misinformation, and extreme politics can trigger suppression.",
      },
      {
        question: "Can you recover from a TikTok shadowban?",
        answer:
          "Yes. Stop posting flagged content, wait 2-4 weeks, and focus on quality content that follows guidelines. Shadowbans typically lift after behavior changes.",
      },
      {
        question: "How do I know if I'm shadowbanned?",
        answer:
          "Signs: sudden engagement drop, videos not appearing in FYP, followers can't find you in search, views plateau at low numbers. Use this tool before posting to prevent shadowbans.",
      },
    ],
    relatedTools: ["caption-ideas", "character-counter", "analytics-summary"],
    ctaText: "Protect your account with Creatop's content compliance tools",
    ctaLink: "/tools",
  },

  "utm-builder": {
    slug: "utm-builder",
    title: "Free UTM Parameter Builder — Track TikTok Links | Creatop",
    description:
      "Build UTM parameters to track TikTok traffic to your website. Create trackable links, measure campaign ROI, and understand which videos drive sales. Free UTM builder.",
    keywords: [
      "utm parameter builder",
      "utm tracking",
      "google analytics utm",
      "tiktok link tracking",
      "track tiktok traffic",
      "utm campaign builder",
      "utm parameter generator",
    ],
    h1: "Track TikTok Traffic with UTM Parameters",
    intro:
      "Generate trackable UTM links for TikTok to measure which videos, creators, and campaigns drive website traffic and conversions. Understand your TikTok ROI.",
    howToSteps: [
      { name: "Enter website URL", text: "Input your website or landing page URL." },
      { name: "Add UTM parameters", text: "Fill in source (tiktok), medium (social), and campaign name." },
      { name: "Generate link", text: "Our tool creates a tracking-enabled URL with all parameters." },
      { name: "Paste in TikTok", text: "Add the UTM link to your TikTok bio or link in captions. Track clicks in Google Analytics." },
    ],
    tips: [
      { title: "Use consistent naming", text: "Name campaigns consistently (e.g., tiktok_aug_fitness_challenge) so your analytics stay organized and comparable." },
      { title: "Track source = tiktok", text: "Always set source as 'tiktok' so you can see TikTok-specific traffic in Google Analytics. Helps you measure ROI by platform." },
      { title: "Test multiple landing pages", text: "Create different UTM links for different videos/audiences pointing to different landing pages. Track what converts best.",
      },
    ],
    faqs: [
      {
        question: "What are UTM parameters?",
        answer:
          "UTM parameters are tags added to URLs that let Google Analytics track traffic source, medium, campaign, content, and keywords. Useful for measuring which TikTok videos drive sales.",
      },
      {
        question: "Do UTM links work on TikTok?",
        answer:
          "Yes. Use them in your bio, pinned comment, or caption links. TikTok will count clicks to your link in analytics. Track these in Google Analytics to measure ROI.",
      },
      {
        question: "How do I see UTM data in Google Analytics?",
        answer:
          "Go to Reports > Traffic Sources > UTM Parameters in GA. Filter by source (tiktok) to see traffic driven by your TikTok marketing efforts.",
      },
    ],
    relatedTools: ["engagement-calculator", "best-time-to-post", "analytics-summary"],
    ctaText: "Automate TikTok campaign tracking with Creatop",
    ctaLink: "/tools/analytics",
  },
};

// Export map for easy component imports
export const TOOL_SLUG_TO_COMPONENT_MAP: Record<string, string> = {
  "character-counter": "CharacterCounter",
  "hashtag-generator": "HashtagGenerator",
  "username-generator": "UsernameGenerator",
  "best-time-to-post": "BestTimeToPost",
  "engagement-calculator": "EngagementCalculator",
  "trending-sounds": "TrendingSounds",
  "caption-ideas": "CaptionIdeas",
  "content-hooks": "ContentHooks",
  "bio-generator": "BioGenerator",
  "video-ideas": "VideoIdeas",
  "collaboration-finder": "CollaborationFinder",
  "analytics-summary": "AnalyticsSummary",
  "audio-text-sync": "AudioTextSync",
  "utm-builder": "UtmBuilder",
  "banned-words-checker": "BannedWordsBasicChecker",
};
