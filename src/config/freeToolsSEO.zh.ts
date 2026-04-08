/**
 * 中文 SEO 配置 — 与 freeToolsSEO.ts(英文)结构完全一致。
 * SEO 规则说明:
 * - title 控制在 60 字符内,关键词前置
 * - description 控制在 155 字符内,一句话卖点 + 免费/无需注册钩子
 * - keywords 覆盖短尾 + 长尾 + 中文习惯叫法(如 "TikTok 违禁词")
 * - h1 自然可读,不堆砌关键词
 * - intro 60-100 字之间,含 1-2 个核心关键词
 */

import type { FreeToolSEOConfig } from "./freeToolsSEO";

export const FREE_TOOLS_SEO_ZH: Record<string, FreeToolSEOConfig> = {
  "character-counter": {
    slug: "character-counter",
    title: "免费 TikTok 字数统计器 — 实时检测标题与简介字符数 | Creatop",
    description:
      "在线统计 TikTok、Instagram、YouTube 标题与简介字符数。实时显示字数上限,帮你写出既合规又高转化的文案。完全免费,无需注册。",
    keywords: [
      "TikTok 字数统计",
      "TikTok 标题字数限制",
      "社交媒体字数统计器",
      "TikTok 简介字数",
      "Instagram 文案字数",
      "YouTube 标题长度",
      "免费字数计算器",
    ],
    h1: "免费社交媒体字数统计器",
    intro:
      "一键统计 TikTok 标题、简介、Instagram 帖子、YouTube 标题的字符数 —— 粘贴文本即可看到已用字数和剩余字数。TikTok 标题最多 2200 字符,但爆款视频的标题通常控制在 150 字符以内。完全免费,无需注册,覆盖所有主流社交平台。",
    howToSteps: [
      { name: "粘贴文本", text: "将 TikTok 标题、简介或其他社交媒体文案复制粘贴到输入框。" },
      { name: "选择平台", text: "选择对应的平台(TikTok、Instagram、YouTube 等),查看该平台的字数限制。" },
      { name: "查看字数", text: "工具会实时显示字符数和距离平台上限的剩余字数。" },
      { name: "按需精简", text: "如果超出限制,直接在编辑框里删改,直到字数符合要求。" },
    ],
    tips: [
      { title: "把钩子放在最前面", text: "TikTok 标题只显示前约 55 个字符,后面会被「查看更多」折叠。把钩子写在开头。" },
      { title: "换行也算字符", text: "换行会占字符数但能提升可读性,用来分隔关键卖点。" },
      { title: "表情符号算两字符", text: "大多数 emoji 算两个字符。接近上限时要留意。" },
    ],
    faqs: [
      {
        question: "TikTok 标题字数上限是多少?",
        answer:
          "TikTok 视频标题最多 2200 字符。但短标题(150 字符以内)在互动数据上通常表现更好。",
      },
      {
        question: "TikTok 简介可以写多少字?",
        answer:
          "TikTok 个人简介上限 80 字符。精炼你的定位 + 一个行动号召(CTA),每个字符都要物尽其用。",
      },
      {
        question: "这个字数统计器免费吗?",
        answer:
          "完全免费,无需注册。你可以无限次使用它来统计任何主流社交平台的字符数。",
      },
    ],
    relatedTools: ["hashtag-generator", "username-generator", "best-time-to-post"],
    ctaText: "想要 AI 帮你写字数刚好的 TikTok 脚本?试试 Creatop 脚本生成器",
    ctaLink: "/tools/script-generator",
  },

  "hashtag-generator": {
    slug: "hashtag-generator",
    title: "免费 TikTok 话题标签生成器 — 按品类获取热门标签 | Creatop",
    description:
      "按品类智能生成 TikTok 热门话题标签。覆盖美妆、美食、健身、科技等垂类,提供高流量、上升期和长尾标签组合。免费,无需注册。",
    keywords: [
      "TikTok 话题标签生成器",
      "TikTok 热门标签",
      "TikTok hashtag 策略",
      "TikTok 最佳标签",
      "免费 hashtag 工具",
      "TikTok 垂类标签",
      "2026 TikTok 爆款标签",
    ],
    h1: "免费 TikTok 话题标签生成器",
    intro:
      "为你的 TikTok 垂类找到最合适的话题标签组合。一键生成按流量、增速和竞争度分类的热门、上升期和长尾标签,最大化视频曝光和推荐率。无论你做美妆、美食、健身、科技,还是 TikTok 小店,这个免费生成器都能帮你的内容精准触达目标人群 —— 无需注册。",
    howToSteps: [
      { name: "输入你的垂类", text: "在生成器里输入你的内容领域(如健身、美食、美妆)。" },
      { name: "浏览推荐标签", text: "查看 AI 生成的标签,按流量、增速和竞争度排序。" },
      { name: "混搭使用", text: "挑选高流量热门标签 + 中流量垂类标签 + 低竞争长尾标签的组合。" },
      { name: "一键复制", text: "一键复制选中的标签,粘贴到 TikTok 视频标题即可发布。" },
    ],
    tips: [
      { title: "用 3-5-2 策略", text: "3 个宽泛热门标签 + 5 个垂类标签 + 2 个长尾标签,覆盖率最佳。" },
      { title: "定期更换标签", text: "不要每条视频都用同一套标签 —— TikTok 算法会判定为重复行为,压低推荐。" },
      { title: "标签配热门音乐", text: "热门标签 + 热门音乐 = 算法双倍加持,推荐效果最明显。" },
    ],
    faqs: [
      {
        question: "TikTok 每条视频应该用几个标签?",
        answer:
          "TikTok 官方建议每条视频使用 3-5 个相关标签。混搭高流量热门标签和垂类长尾标签效果最佳。",
      },
      {
        question: "话题标签在 TikTok 上真的有用吗?",
        answer:
          "有用。话题标签帮助 TikTok 算法对你的内容分类,推送给精准人群。合理使用标签能显著提升视频曝光。",
      },
      {
        question: "什么是长尾标签?",
        answer:
          "长尾标签是更具体、竞争度更低的标签(例如 #30天健身挑战 vs #健身)。它们帮你触达更精准的受众,同时竞争对手更少。",
      },
    ],
    relatedTools: ["best-time-to-post", "engagement-calculator", "character-counter"],
    ctaText: "想让 AI 帮你写带优化标签的整条 TikTok 脚本?试试 Creatop",
    ctaLink: "/tools/script-generator",
  },

  "username-generator": {
    slug: "username-generator",
    title: "免费 TikTok 用户名生成器 — 创意账号名灵感 | Creatop",
    description:
      "按品类、姓名和风格生成独特的 TikTok 用户名。创意、好记、易搜索的账号名建议,帮你打造鲜明的 TikTok 品牌。免费,即时出结果。",
    keywords: [
      "TikTok 用户名生成器",
      "TikTok 账号名灵感",
      "创意 TikTok 账号名",
      "TikTok 昵称生成器",
      "好听的 TikTok 用户名",
      "TikTok 小店用户名灵感",
      "社交媒体用户名生成",
    ],
    h1: "免费 TikTok 用户名生成器",
    intro:
      "为你的品牌和垂类生成独一无二、容易记忆的 TikTok 用户名。输入你的内容类别和风格偏好,即时获得朗朗上口、便于搜索、尚未被占用的账号名建议。用户名是潜在粉丝看到的第一印象 —— 在你发第一条视频之前,就让它代表你的内容。专为创作者、卖家和 TikTok 小店团队打造。",
    howToSteps: [
      { name: "输入你的名字或品牌", text: "输入真名、品牌名,或与你的内容垂类相关的关键词。" },
      { name: "选择风格", text: "从专业、活泼、美学、洗脑等风格中挑一个,匹配你的品牌调性。" },
      { name: "浏览生成结果", text: "查看 AI 根据你的输入和风格生成的多个用户名建议。" },
      { name: "检查可用性", text: "复制你喜欢的用户名,到 TikTok 搜索一下确认是否被占用。" },
    ],
    tips: [
      { title: "控制在 15 字符以内", text: "越短的用户名越好记、好输入、好 @。尽量简洁。" },
      { title: "避免数字和下划线", text: "纯字母的用户名看起来更专业,口头传播时也不容易出错。" },
      { title: "全平台保持一致", text: "在 TikTok、Instagram、YouTube 上尽量用同一个用户名,建立统一的品牌识别。" },
    ],
    faqs: [
      {
        question: "什么样的 TikTok 用户名算好?",
        answer:
          "好的 TikTok 用户名通常具备:简短(24 字符以内)、好记、与垂类相关、没有过多数字或特殊符号这几个特点。",
      },
      {
        question: "TikTok 用户名可以改吗?",
        answer:
          "可以。TikTok 每 30 天允许修改一次用户名。进入「个人主页 > 编辑个人资料 > 用户名」即可修改。",
      },
      {
        question: "怎么查某个 TikTok 用户名是否可用?",
        answer:
          "在 TikTok 搜索该用户名,或尝试修改成它。我们的生成器会生成独特的组合,被占用的可能性更低。",
      },
    ],
    relatedTools: ["character-counter", "hashtag-generator", "engagement-calculator"],
    ctaText: "用 AI 驱动的内容创作工具打造你的 TikTok 品牌",
    ctaLink: "/tools",
  },

  "best-time-to-post": {
    slug: "best-time-to-post",
    title: "TikTok 最佳发布时间 — 免费发布时段规划工具 | Creatop",
    description:
      "根据时区查看 TikTok 最佳发布时间。数据驱动的发布时段推荐,最大化互动率和 For You 曝光。免费工具,无需注册。",
    keywords: [
      "TikTok 最佳发布时间",
      "TikTok 发布时间表",
      "TikTok 什么时候发布",
      "2026 TikTok 发布时间",
      "TikTok 最优发布时段",
      "TikTok 互动高峰时段",
      "TikTok 算法时间",
    ],
    h1: "TikTok 最佳发布时间",
    intro:
      "用数据驱动的发布时间,最大化 TikTok 互动率。选择你的时区,即可查看每天发布视频的黄金时段,依据是目标人群在平台上最活跃的时间。TikTok 算法奖励早期互动 —— 发布后前两小时的数据决定了你能否冲上 For You 页面,时间点选对能显著提升爆款概率。",
    howToSteps: [
      { name: "选择时区", text: "选择你所在的时区,确保显示的发布时间准确。" },
      { name: "查看热力图", text: "查看按星期展示的互动热力图,区分高、中、低活跃时段。" },
      { name: "锁定黄金时段", text: "关注绿色(最佳)时段 —— 这些是你目标受众最活跃的时间。" },
      { name: "规划发布日历", text: "根据推荐时段安排你的内容日历,最大化触达效果。" },
    ],
    tips: [
      { title: "也要测试非高峰时段", text: "非高峰时段竞争更少,有时反而能获得更高曝光。建议做对比测试。" },
      { title: "兼顾粉丝时区", text: "如果粉丝遍布全球,选择覆盖 Top 2-3 地区高峰时段的交叉时间发布。" },
      { title: "持续追踪并调整", text: "用 TikTok Analytics 比对推荐时段和实际数据,不断优化自己的发布节奏。" },
    ],
    faqs: [
      {
        question: "TikTok 最佳发布时间是什么时候?",
        answer:
          "一般来说,周二到周四的上午 10 点-12 点、晚上 7 点-9 点(本地时间)效果最好。但具体时段因垂类和粉丝所在地区而异。",
      },
      {
        question: "发布时间真的影响 TikTok 播放量吗?",
        answer:
          "影响很大。粉丝活跃时段发布能获得更多早期互动,这会触发 TikTok 算法把视频推送给更多 For You 用户。",
      },
      {
        question: "TikTok 应该多久发一条?",
        answer:
          "TikTok 建议每天发布 1-4 条。相比频次,稳定性更重要 —— 找到你能坚持的节奏并长期执行。",
      },
    ],
    relatedTools: ["hashtag-generator", "engagement-calculator", "script-timer"],
    ctaText: "用 Creatop 的 AI 脚本生成器,几秒钟写出爆款 TikTok 脚本",
    ctaLink: "/tools/script-generator",
  },

  "engagement-calculator": {
    slug: "engagement-calculator",
    title: "免费 TikTok 互动率计算器 — 衡量账号表现 | Creatop",
    description:
      "即时计算 TikTok 互动率。输入播放量、点赞、评论、分享数,和行业基准对比,找到改进方向。免费,无需注册。",
    keywords: [
      "TikTok 互动率计算器",
      "TikTok 互动率",
      "互动率计算",
      "TikTok 数据分析工具",
      "社交媒体互动率",
      "TikTok 账号表现",
      "达人互动率",
    ],
    h1: "免费 TikTok 互动率计算器",
    intro:
      "用免费的互动率计算器衡量你的 TikTok 账号表现。输入点赞、评论、分享和粉丝数,即刻得出准确的互动率,然后和垂类行业基准对比。健康的 TikTok 互动率通常在 4-18% 之间。这个工具告诉你现在处在什么水平,以及该优化哪些指标。",
    howToSteps: [
      { name: "输入数据", text: "从 TikTok Analytics 复制你的播放、点赞、评论、分享、收藏数据并填入。" },
      { name: "计算互动率", text: "点击计算按钮,立即得出百分比形式的互动率。" },
      { name: "对比行业基准", text: "查看你的互动率在你所在粉丝区间的行业平均水平中处于什么位置。" },
      { name: "获取优化建议", text: "根据你的结果,查看针对性的提升建议。" },
    ],
    tips: [
      { title: "看周均不看单条", text: "单条视频表现波动大。追踪每周平均互动率,趋势更有参考价值。" },
      { title: "评论权重最高", text: "TikTok 算法非常看重评论。在标题里多提问,引导用户评论互动。" },
      { title: "按垂类对比", text: "金融类 3% 已经优秀,美妆类可能 8% 才算平均。对标同垂类数据才有意义。" },
    ],
    faqs: [
      {
        question: "多少的 TikTok 互动率算好?",
        answer:
          "4-6% 属于良好,超过 10% 属于优秀。互动率和粉丝数相关 —— 小账号通常互动率更高。",
      },
      {
        question: "TikTok 互动率怎么算?",
        answer:
          "TikTok 互动率 =(点赞 + 评论 + 分享)/ 播放量 × 100%。有些算法也会把收藏和主页访问纳入计算。",
      },
      {
        question: "为什么我的互动率在下降?",
        answer:
          "常见原因:发布时间不对、内容质量不稳定、不回评论、或算法正在用新人群测试你的内容。",
      },
    ],
    relatedTools: ["best-time-to-post", "hashtag-generator", "character-counter"],
    ctaText: "用 AI 优化的 TikTok 脚本,大幅提升互动率",
    ctaLink: "/tools/script-generator",
  },

  "script-timer": {
    slug: "script-timer",
    title: "免费 TikTok 脚本计时器 — 估算视频时长 | Creatop",
    description:
      "根据脚本文本估算 TikTok 视频时长。按字数和语速计算,精准对齐 15 秒、30 秒、60 秒时长要求。免费工具。",
    keywords: [
      "TikTok 脚本计时器",
      "视频脚本时长计算",
      "字数换算视频时长",
      "TikTok 视频时长规划",
      "脚本字数计时",
      "语速计算器",
      "TikTok 脚本时长",
    ],
    h1: "免费 TikTok 脚本计时器",
    intro:
      "拍摄前就精准规划 TikTok 视频时长。粘贴脚本即可看到慢速、正常、快速三档语速下的朗读时长,完美对齐 15 秒、30 秒、60 秒或 3 分钟 TikTok 时长格式。不再拍完才发现超时 —— 开拍前就知道脚本到底多长。",
    howToSteps: [
      { name: "粘贴脚本", text: "将你的 TikTok 视频脚本或配音文案复制粘贴到输入框。" },
      { name: "调整语速", text: "选择语速:慢速(120 字/分)、正常(150 字/分)、快速(180 字/分)。" },
      { name: "查看时长", text: "根据字数和语速,工具会显示估算的视频时长(秒/分钟)。" },
      { name: "删改脚本", text: "根据目标时长(15s、30s、60s)删减或扩充脚本内容。" },
    ],
    tips: [
      { title: "先按 30 秒写", text: "30 秒 TikTok 视频的完播率最高。先从 30 秒入手,再按需调整。" },
      { title: "加入停顿标记", text: "在脚本里标注自然的停顿点 —— 每个 0.5-1 秒,能显著提升观众留存。" },
      { title: "一定要口播验证", text: "工具只能估算,最准确的还是实际口播一遍核对。" },
    ],
    faqs: [
      {
        question: "30 秒 TikTok 能装下多少字?",
        answer:
          "以正常语速(150 字/分)计算,30 秒约 75 个英文单词 / 约 130 个中文字。快节奏 TikTok(180 字/分)可以装下约 90 个英文单词 / 160 个中文字。",
      },
      {
        question: "TikTok 最理想的视频时长是多少?",
        answer:
          "TikTok 小店带货视频 30-60 秒表现最佳。常规内容方面,21-34 秒的视频完播率最高。",
      },
      {
        question: "怎么给 TikTok 脚本计时?",
        answer:
          "把脚本粘贴到我们的计时工具,即刻获得时长估算。你可以在慢速(120 字/分)到快速(180 字/分)之间调整,匹配你的口播风格。",
      },
    ],
    relatedTools: ["character-counter", "best-time-to-post", "banned-words-checker"],
    ctaText: "让 AI 帮你写时长精准的 TikTok 脚本",
    ctaLink: "/tools/script-generator",
  },

  "utm-builder": {
    slug: "utm-builder",
    title: "免费 UTM 链接生成器 — 追踪 TikTok 广告效果 | Creatop",
    description:
      "为 TikTok 广告生成 UTM 追踪链接。预设 TikTok 小店、广告、主页链接模板,精准追踪来源和转化。免费,即时生成。",
    keywords: [
      "UTM 链接生成器",
      "UTM 生成器",
      "TikTok UTM 追踪",
      "广告链接生成",
      "UTM 参数生成",
      "Google Analytics UTM",
      "TikTok 小店追踪链接",
    ],
    h1: "免费 TikTok UTM 链接生成器",
    intro:
      "生成 UTM 追踪链接,在 Google Analytics 或其他分析平台精确衡量 TikTok 广告效果。内置 TikTok 小店联盟链接、付费广告、自然帖子的预设模板,一键完成。不再猜测哪条视频带来成交 —— 为每个链接打标签,直接看到流量和转化来源。",
    howToSteps: [
      { name: "输入目标 URL", text: "粘贴你要追踪的落地页、网站或商品链接。" },
      { name: "填写 UTM 参数", text: "填写 source(tiktok)、medium(social/paid)、campaign 活动名,以及可选的 content 标识。" },
      { name: "或选用模板", text: "直接选用 TikTok 小店、TikTok 广告或主页 bio 链接的预设模板,一键填充。" },
      { name: "复制带标签的链接", text: "复制生成的 UTM 链接,用于 TikTok 主页、商品链接或广告投放。" },
    ],
    tips: [
      { title: "命名保持一致", text: "统一用小写和连字符(如 'spring-sale-2026'),保证分析数据干净、易筛选。" },
      { title: "bio 链接建议缩短", text: "UTM 链接很长。TikTok 主页 bio 链接建议用 Bitly 这类工具缩短,保持美观。" },
      { title: "每条都要打标签", text: "哪怕是自然发布的 bio 链接也要带 UTM 标签,才能衡量它的流量贡献。" },
    ],
    faqs: [
      {
        question: "什么是 UTM 参数?",
        answer:
          "UTM 参数是加在 URL 末尾的标签,用于追踪流量来源。包括 source(来源,如 tiktok)、medium(渠道类型)、campaign(活动名)、content(内容标识)等。",
      },
      {
        question: "怎么用 UTM 追踪 TikTok 小店销量?",
        answer:
          "在 TikTok 主页 bio 链接或商品 URL 里加上 UTM 参数。设置 source=tiktok、medium=social、campaign=活动名,就能在 Google Analytics 里追踪转化。",
      },
      {
        question: "UTM 链接在 TikTok 上能正常工作吗?",
        answer:
          "可以。UTM 链接在 TikTok 主页 bio、TikTok 小店商品链接、广告落地页都能正常使用,帮你追踪哪类内容带来最多流量和成交。",
      },
    ],
    relatedTools: ["engagement-calculator", "best-time-to-post", "hashtag-generator"],
    ctaText: "用 Creatop 视频分析工具,深度剖析 TikTok 广告表现",
    ctaLink: "/tools/video-analyzer",
  },

  "banned-words-checker": {
    slug: "banned-words-checker",
    title: "免费 TikTok 违禁词检测 — 避免限流和封号 | Creatop",
    description:
      "在线检测 TikTok 标题或脚本中的违禁词,避免限流、降权或封号。覆盖 TikTok 小店、医疗健康等敏感品类。免费,即时出结果。",
    keywords: [
      "TikTok 违禁词检测",
      "TikTok 限流检测",
      "TikTok 敏感词",
      "TikTok 内容审核",
      "避免 TikTok 限流",
      "TikTok 违禁词列表",
      "TikTok 小店违禁词",
    ],
    h1: "免费 TikTok 违禁词检测工具",
    intro:
      "在发布前检测 TikTok 脚本和标题中可能触发限流、降权或封号的违禁词。TikTok 算法会悄悄过滤包含敏感词的内容 —— 通常不会通知创作者。把你的标题或脚本粘贴进来,自动识别金融、医疗、受限商品等品类里的风险表达,保住你的流量和账号权重。",
    howToSteps: [
      { name: "粘贴内容", text: "把 TikTok 标题、脚本或商品描述复制到检测框。" },
      { name: "运行扫描", text: "点击扫描,对照我们的 TikTok 违禁词和受限词库进行检测。" },
      { name: "查看标记词", text: "查看被高亮的风险词,附带风险等级(严重/高/中/低)。" },
      { name: "替换并重测", text: "把风险词替换成安全的替代说法,再次扫描直到内容干净为止。" },
    ],
    tips: [
      { title: "每次发布前都要扫", text: "TikTok 的违禁词库经常更新。发布前务必重新检测一遍。" },
      { title: "留意 TikTok 小店术语", text: "「治愈」「保证」「包治」这类医疗/承诺性表达对 TikTok 小店内容风险极高。" },
      { title: "谐音词要小心用", text: "虽然创作者会用谐音(如 unalive、seggs)绕过审查,但 TikTok AI 越来越能识破这些变形。" },
    ],
    faqs: [
      {
        question: "TikTok 都禁哪些词?",
        answer:
          "TikTok 限制的词包括暴力、毒品、露骨内容以及某些健康宣称。TikTok 小店还额外禁止「神奇疗效」「效果保证」等商业承诺类词汇。",
      },
      {
        question: "怎么判断自己是不是被限流了?",
        answer:
          "限流的信号包括:播放量突然暴跌、视频搜不到、For You 页不再推送你的内容。用这个检测工具可以预防这种情况。",
      },
      {
        question: "违禁词会影响 TikTok 小店商品吗?",
        answer:
          "会。TikTok 小店有更严格的内容政策。商品描述或直播中使用违禁词可能导致商品下架甚至账号处罚。",
      },
    ],
    relatedTools: ["character-counter", "script-timer", "hashtag-generator"],
    ctaText: "用 Creatop 生成合规的 AI 脚本,自动规避 TikTok 违禁词",
    ctaLink: "/tools/script-generator",
  },

  "thumbnail-maker": {
    slug: "thumbnail-maker",
    title: "免费 TikTok 封面制作工具 — 吸睛视频封面 | Creatop",
    description:
      "在线制作专业 TikTok 视频封面。支持文字叠加、滤镜、特效,无需设计技能。导出 TikTok 标准尺寸。免费工具。",
    keywords: [
      "TikTok 封面制作",
      "TikTok 视频封面生成",
      "TikTok 封面生成器",
      "制作 TikTok 封面",
      "免费视频封面工具",
      "TikTok 封面图编辑",
      "社交媒体封面制作",
    ],
    h1: "免费 TikTok 封面制作工具",
    intro:
      "几秒钟设计出让人停下滑动的 TikTok 视频封面 —— 完全在浏览器里完成。上传视频截图,叠加粗体文字,调整亮度对比度,加背景模糊,按 TikTok 推荐尺寸导出。无需设计技能,无需安装软件。一张好封面能显著提升主页网格和搜索结果里的点击率。",
    howToSteps: [
      { name: "上传图片", text: "上传视频截图或任意图片作为封面底图。" },
      { name: "添加文字", text: "添加最多 3 层文字,支持自定义字体、颜色、描边效果。" },
      { name: "应用特效", text: "调整亮度、对比度、模糊等视觉效果,让封面更抢眼。" },
      { name: "导出使用", text: "导出 1080x1920 分辨率图片,直接设置为 TikTok 视频封面。" },
    ],
    tips: [
      { title: "用对比强烈的配色", text: "白字黑描边(或反之)在任何背景上都能看清。避免用低对比度的配色。" },
      { title: "文字要极简", text: "封面上最多 3-5 个字。要在 TikTok 网格小图里也能看清。" },
      { title: "用情绪或动作", text: "封面上有强烈表情或动作瞬间的,点击率明显更高。" },
    ],
    faqs: [
      {
        question: "TikTok 封面应该多大尺寸?",
        answer:
          "TikTok 封面应为 1080x1920 像素(9:16 竖屏比例)。我们的工具默认输出这个尺寸,完美适配平台显示。",
      },
      {
        question: "可以给 TikTok 封面加文字吗?",
        answer:
          "可以。工具支持多层文字,可自定义字体、颜色、描边、阴影。最多可添加 3 层文字,制作出吸睛的封面。",
      },
      {
        question: "TikTok 封面会影响播放量吗?",
        answer:
          "会。自定义封面能显著提升主页点击率。有清晰文字和视觉亮点的封面,能从主页访客那里获得更多主动点击。",
      },
    ],
    relatedTools: ["background-remover", "image-compressor", "color-palette-generator"],
    ctaText: "用 AI 一站式创作完整 TikTok 内容 —— 脚本、封面一次搞定",
    ctaLink: "/tools",
  },

  "background-remover": {
    slug: "background-remover",
    title: "免费 AI 抠图 / 去背景工具 — 一键移除图片背景 | Creatop",
    description:
      "AI 一键去除图片背景,完全免费无需注册。支持透明、白色或任意纯色背景。TikTok 小店商品图必备,数据不上传服务器。",
    keywords: [
      "抠图工具",
      "AI 去背景",
      "免费去背景",
      "透明背景生成",
      "商品图抠图",
      "在线去背景",
      "TikTok 小店商品图编辑",
    ],
    h1: "免费 AI 抠图 / 去背景工具",
    intro:
      "AI 一键去除图片背景 —— 无需注册,数据完全不上传服务器。整个处理过程在你的浏览器里本地运行,兼顾隐私和速度。专为 TikTok 小店商品图、创作者头像、社交媒体内容打造。支持 PNG、JPG、WebP 文件,最大 50MB。可替换为透明背景、纯色背景,或保留透明 PNG。",
    howToSteps: [
      { name: "上传图片", text: "拖拽或点击上传 PNG、JPEG、WebP 图片(最大 4096x4096 像素)。" },
      { name: "等待 AI 处理", text: "ONNX 神经网络在浏览器里本地运行,自动识别主体并分离背景。" },
      { name: "选择新背景", text: "选择透明、白色或任意自定义颜色作为新背景。" },
      { name: "下载结果", text: "保存为高质量 PNG 图片,即可使用。" },
    ],
    tips: [
      { title: "用高对比度图片", text: "主体和背景对比越明显,抠图效果越干净。" },
      { title: "商品图必备", text: "TikTok 小店要求干净的白色背景。一键去背景后直接设为白底,全流程一步完成。" },
      { title: "批量处理更快", text: "连续处理多张商品图时,AI 模型会常驻内存,后续处理速度会更快。" },
    ],
    faqs: [
      {
        question: "AI 去背景工具是怎么工作的?",
        answer:
          "工具使用 ONNX 神经网络,在你的浏览器里本地运行。它分析图片、识别主体、去除背景 —— 全过程不上传到任何服务器。",
      },
      {
        question: "我的图片数据安全吗?",
        answer:
          "完全安全。所有处理都在你本地浏览器里完成。图片不会上传到我们的服务器,彻底保护你的隐私和数据安全。",
      },
      {
        question: "支持哪些图片格式?",
        answer:
          "支持 PNG、JPEG、WebP 图片。输出为 PNG 格式以支持透明背景。建议最大尺寸 4096x4096 像素。",
      },
    ],
    relatedTools: ["image-compressor", "watermark-remover", "thumbnail-maker"],
    ctaText: "用 Creatop AI 工具,打造专业 TikTok 小店商品内容",
    ctaLink: "/tools",
  },

  "image-compressor": {
    slug: "image-compressor",
    title: "免费图片压缩工具 — 无损压缩 JPG/PNG/WebP | Creatop",
    description:
      "在线压缩图片最多 90%,视觉无损。支持 JPEG、PNG、WebP 批量压缩,自动修正 EXIF 方向。免费工具,数据不上传服务器。",
    keywords: [
      "图片压缩工具",
      "在线压缩图片",
      "减小图片大小",
      "免费图片优化",
      "JPEG 压缩",
      "PNG 压缩",
      "批量图片压缩",
    ],
    h1: "免费图片压缩工具",
    intro:
      "图片压缩最多 90%,视觉上几乎无差别 —— 整个过程在浏览器里本地完成,不上传服务器。完美适配 TikTok 小店商品图、社交媒体帖子、网站内容等对加载速度敏感的场景。TikTok 小店建议商品图单张不超过 500KB。拖入图片,几秒下载压缩后的版本。",
    howToSteps: [
      { name: "上传图片", text: "拖拽或批量上传 JPEG、PNG、WebP 图片到压缩器。" },
      { name: "调整质量", text: "用质量滑块在文件大小和画质间找到平衡。默认设置适配大多数场景。" },
      { name: "对比预览", text: "左右对比原图和压缩后的效果,确认画质可接受。" },
      { name: "下载文件", text: "单张下载或一键下载全部压缩后的图片。" },
    ],
    tips: [
      { title: "80% 是最佳甜点", text: "JPEG 图片压到 80% 质量,文件通常能减少 60-70%,肉眼几乎看不出差异。" },
      { title: "网页场景用 WebP", text: "相同画质下,WebP 格式比 JPEG 再小 25-35%。非常适合网页图片。" },
      { title: "上传前先压缩", text: "TikTok 小店商品图上传前一定先压缩 —— 加载更快,买家体验更好。" },
    ],
    faqs: [
      {
        question: "图片最多能压缩多少?",
        answer:
          "大部分图片能压缩 60-90%,视觉上没有损失。我们的工具使用智能压缩,在大幅减小文件的同时保留画质。",
      },
      {
        question: "压缩会影响图片质量吗?",
        answer:
          "工具使用先进的压缩算法,最大程度减少画质损失。在默认设置下,大多数人无法区分原图和压缩后的版本。",
      },
      {
        question: "可以批量压缩吗?",
        answer:
          "可以。批量压缩功能支持同时处理多张图片。每张图片在独立的 Web Worker 线程中处理,性能更优。",
      },
    ],
    relatedTools: ["background-remover", "thumbnail-maker", "watermark-remover"],
    ctaText: "用 Creatop 优化你的整个 TikTok 内容流程",
    ctaLink: "/tools",
  },

  "watermark-remover": {
    slug: "watermark-remover",
    title: "免费水印去除工具 — 在线消除图片水印 | Creatop",
    description:
      "AI 多轮修复算法去除图片水印。支持画笔或矩形框选水印区域,自然重建背景。免费在线工具,数据不上传服务器。",
    keywords: [
      "去水印工具",
      "图片去水印",
      "在线去水印",
      "照片水印去除",
      "水印擦除",
      "图像修复工具",
      "去除图片文字",
    ],
    h1: "免费图片去水印工具",
    intro:
      "用 AI 多轮修复算法去除自己图片上的水印,自然重建水印覆盖的内容。用画笔或矩形框选水印区域,AI 自动填充。适用于清理带水印的截图、找回你自己的商品图、或在复用内容前去掉文字叠加。完全在浏览器里运行 —— 不需要注册账号。",
    howToSteps: [
      { name: "上传图片", text: "上传含有水印、需要去除的图片。" },
      { name: "框选水印", text: "用画笔或矩形框选你要擦除的水印区域。" },
      { name: "一键去除", text: "点击去除按钮,多轮修复算法会用周边像素重建水印区域。" },
      { name: "下载图片", text: "预览效果,下载无水印的 PNG 图片。" },
    ],
    tips: [
      { title: "框略大于水印", text: "在水印周围留一点边距,让 AI 和周围区域融合得更自然。" },
      { title: "简单背景效果最佳", text: "纯色或渐变背景上的水印去除效果最干净。复杂纹理可能需要手动修补。" },
      { title: "仅用于你自己的图片", text: "本工具仅用于去除你自己拥有或已获授权的图片水印。" },
    ],
    faqs: [
      {
        question: "去水印工具是怎么工作的?",
        answer:
          "工具使用递增半径(6px、12px、18px)的多轮修复算法,用周边像素数据重建水印区域,实现自然的融合效果。",
      },
      {
        question: "任何水印都能去掉吗?",
        answer:
          "对半透明或小面积文字水印效果最佳。大面积、不透明、覆盖范围广的水印去除后可能留有可见痕迹。",
      },
      {
        question: "去水印合法吗?",
        answer:
          "只能去除你自己拥有或已获授权编辑的图片水印。未经授权去除受版权保护的图片水印可能违反版权法。",
      },
    ],
    relatedTools: ["background-remover", "image-compressor", "thumbnail-maker"],
    ctaText: "用 Creatop AI 套件,更快地编辑和创作 TikTok 内容",
    ctaLink: "/tools",
  },

  "color-palette-generator": {
    slug: "color-palette-generator",
    title: "免费图片配色提取工具 — 一键获取品牌色 | Creatop",
    description:
      "AI K-means++ 聚类算法从图片提取配色。一键获取 4-10 种主色调和 HEX 色值。打造统一的 TikTok 内容品牌风格。免费工具。",
    keywords: [
      "配色提取",
      "图片取色",
      "图片颜色提取",
      "照片配色方案",
      "品牌色提取",
      "图片 HEX 色值",
      "配色方案生成器",
    ],
    h1: "免费图片配色提取工具",
    intro:
      "用 AI K-means++ 聚类算法从任意图片提取精美的配色方案。上传商品图、场景照或品牌图片,即刻获得主色调和对应的 HEX 色值。完美适用于打造统一的 TikTok 小店店铺风格、视频封面配色、社交媒体帖子视觉。一键复制任意 HEX 色值 —— 无需设计软件。",
    howToSteps: [
      { name: "上传图片", text: "上传任意照片、截图或设计稿,提取其配色。" },
      { name: "设置颜色数量", text: "选择提取 4、6、8 或 10 种主色。" },
      { name: "查看配色方案", text: "查看 AI 提取的配色,附带 HEX 色值,并高亮显示主导色。" },
      { name: "复制色值", text: "点击任意颜色即可复制 HEX 色值,直接用于你的设计或 CSS。" },
    ],
    tips: [
      { title: "从商品图提取品牌色", text: "从你表现最好的 TikTok 封面图提取配色,形成统一的品牌色系。" },
      { title: "从 6 种颜色开始", text: "6 种颜色是细节和实用性之间的最佳平衡,适合大多数品牌规范。" },
      { title: "建立品牌风格指南", text: "保存提取的配色,应用到所有 TikTok 内容、图形设计、商品图上。" },
    ],
    faqs: [
      {
        question: "配色提取是怎么工作的?",
        answer:
          "我们使用 K-means++ 聚类算法,通过智能分组相似像素找到图片中最具代表性的颜色 —— 比简单的平均算法更准确。",
      },
      {
        question: "能提取多少种颜色?",
        answer:
          "你可以选择提取 4、6、8 或 10 种颜色。主导色会有特殊标记,方便你识别最突出的那个颜色。",
      },
      {
        question: "色值可以复制吗?",
        answer:
          "可以。每个颜色都附带 HEX 色值,一键即可复制。可直接用于设计软件、CSS 或品牌规范文档。",
      },
    ],
    relatedTools: ["thumbnail-maker", "background-remover", "image-compressor"],
    ctaText: "用 Creatop AI 工具打造品牌统一的 TikTok 内容",
    ctaLink: "/tools",
  },

  "video-to-gif": {
    slug: "video-to-gif",
    title: "免费视频转 GIF 工具 — MP4 转 GIF 在线转换 | Creatop",
    description:
      "视频转高质量 GIF,Floyd-Steinberg 抖动算法保证平滑效果。支持裁剪、调整帧率和尺寸。免费在线工具,数据不上传服务器。",
    keywords: [
      "视频转 GIF",
      "MP4 转 GIF",
      "在线视频转 GIF",
      "视频 GIF 生成器",
      "免费视频转 GIF",
      "从视频制作 GIF",
      "TikTok 视频转 GIF",
    ],
    h1: "免费视频转 GIF 工具",
    intro:
      "使用 Floyd-Steinberg 抖动算法和颜色优化,将视频转换为高质量 GIF —— 完全在浏览器里处理,无需上传文件。精准裁剪循环片段、调整尺寸、设置帧率,确保播放流畅。非常适合制作商品演示循环动图、反应 GIF、以及用于 TikTok、Instagram Stories 和聊天应用的短片段。",
    howToSteps: [
      { name: "上传视频", text: "选择本地的 MP4、WebM 或 MOV 视频文件。" },
      { name: "裁剪片段", text: "设置起止时间,精准选择要转换为 GIF 的视频片段。" },
      { name: "调整参数", text: "自定义输出 GIF 的尺寸、帧率(FPS)和画质。" },
      { name: "转换下载", text: "点击转换并下载 GIF,Floyd-Steinberg 抖动算法保证色彩平滑。" },
    ],
    tips: [
      { title: "GIF 控制在 5 秒内", text: "短 GIF 循环效果更好,文件也更小 —— 非常适合社交媒体的反应和预览场景。" },
      { title: "10-15 FPS 足够", text: "帧率越高,文件越大。12 FPS 对大多数场景已经足够流畅。" },
      { title: "转换前先缩小尺寸", text: "网页使用 480px 宽度通常足够,能把文件控制在 5MB 以内。" },
    ],
    faqs: [
      {
        question: "支持哪些视频格式?",
        answer:
          "工具支持 MP4、WebM、MOV 视频格式。上传视频后自定义 GIF 参数即可转换。",
      },
      {
        question: "什么是 Floyd-Steinberg 抖动?",
        answer:
          "Floyd-Steinberg 是一种误差扩散算法,能让 GIF 的色彩过渡更平滑。它减少了从百万色缩减到 256 色时出现的色带效应。",
      },
      {
        question: "怎么让 GIF 文件更小?",
        answer:
          "缩小尺寸、降低帧率(10-15 FPS 通常够用)、裁短时长。我们的全局调色板优化算法也能在保持画质的前提下进一步减小文件。",
      },
    ],
    relatedTools: ["thumbnail-maker", "image-compressor", "color-palette-generator"],
    ctaText: "用 Creatop AI 视频工具创作爆款 TikTok 内容",
    ctaLink: "/tools/video-analyzer",
  },

  "video-download": {
    slug: "video-download",
    title: "免费 TikTok 视频下载器 — 无水印高清 MP4 | Creatop",
    description:
      "粘贴 TikTok 分享链接,一键下载无水印高清 MP4 视频。每天 5 次免费下载,无需注册、无需安装 App,手机电脑均可使用。",
    keywords: [
      "TikTok 视频下载",
      "tiktok 无水印下载",
      "抖音国际版下载",
      "TikTok 视频保存",
      "免费 tiktok 下载工具",
      "tiktok mp4 下载",
    ],
    h1: "免费 TikTok 视频下载器",
    intro:
      "粘贴 TikTok 视频分享链接,秒下无水印高清 MP4。每天 5 次免费额度,无需注册、无需安装 App,桌面端、iPhone、Android 全兼容。适合创作者收集素材、品牌归档 UGC、投手研究爆款参考。",
    howToSteps: [
      { name: "复制 TikTok 链接", text: "打开 TikTok 视频,点击分享按钮并选择「复制链接」。" },
      { name: "粘贴到下载器", text: "将分享链接粘贴到上方输入框。" },
      { name: "点击下载视频", text: "工具自动抓取无水印 MP4 并开始下载。" },
      { name: "保存到本地", text: "高清 MP4 直接保存到设备,可二次剪辑或归档。" },
    ],
    tips: [
      { title: "每日 5 次免费额度", text: "每天免费下载 5 条无水印视频,午夜按本地时间自动重置。" },
      { title: "默认高清源", text: "工具自动抓取可用的最高画质源(通常为 1080P MP4),方便后续剪辑或二创。" },
      { title: "仅支持公开视频", text: "私密账号或地区受限的视频无法抓取,请确认链接可公开访问。" },
    ],
    faqs: [
      {
        question: "下载 TikTok 无水印视频合法吗?",
        answer:
          "个人参考、学习、合理引用场景下一般没问题。请务必注明原作者,切勿把他人作品二次上传冒充原创或用于商业用途。",
      },
      {
        question: "每天最多能下几条?",
        answer: "每天免费下载上限为 5 条,按本地时间午夜自动重置,无需注册。",
      },
      {
        question: "iPhone 和安卓能用吗?",
        answer: "可以。任何现代浏览器(桌面、iPhone、Android)都能直接使用,无需安装 App。",
      },
    ],
    relatedTools: ["watermark-remover", "video-to-gif", "background-remover"],
    ctaText: "需要无限下载 + AI 视频分析?升级 Creatop Pro",
    ctaLink: "/tools/video-analyzer",
  },

  "audio-extract": {
    slug: "audio-extract",
    title: "免费 TikTok 音频提取工具 — 一键提取 MP3/WAV | Creatop",
    description:
      "粘贴 TikTok 链接,秒提取高品质 WAV 音频。无限次、完全免费、无需注册。适合抓热门 BGM、保存旁白、搭建素材库。",
    keywords: [
      "TikTok 音频提取",
      "tiktok 音频下载",
      "tiktok 提取 mp3",
      "tiktok 转 wav",
      "抖音音频提取",
      "免费音频提取工具",
    ],
    h1: "免费 TikTok 音频提取工具",
    intro:
      "粘贴 TikTok 视频链接,一键提取高品质 WAV 音频 —— 无限次、完全免费。适合抓热门 BGM、保存旁白参考、积累音效素材库。粘贴分享链接即可下载到本地,无需注册、无需积分、无水印。",
    howToSteps: [
      { name: "复制 TikTok 链接", text: "打开 TikTok 视频,点击分享并选择「复制链接」。" },
      { name: "粘贴到提取器", text: "将分享链接粘贴到上方输入框。" },
      { name: "点击提取音频", text: "工具自动抓取视频、剥离音轨并导出为 WAV。" },
      { name: "保存 WAV 文件", text: "音频文件直接下载到设备,可直接导入剪辑软件。" },
    ],
    tips: [
      { title: "无限次免费提取", text: "与视频下载不同,音频提取没有每日限制,可不限次数使用。" },
      { title: "WAV 保真导出", text: "导出为 WAV(非 MP3),保留原始音质,方便 Premiere、Final Cut、DaVinci 直接调用。" },
      { title: "热门 BGM 请标注", text: "复用热门音乐时请标注原创,并注意 TikTok 的音乐授权条款。" },
    ],
    faqs: [
      {
        question: "音频提取免费吗?",
        answer: "完全免费,无限次,无需注册、无需积分、无每日限制。",
      },
      {
        question: "导出格式是什么?",
        answer: "默认导出 WAV 格式,保留原始音质,兼容 Premiere、Final Cut、DaVinci Resolve 等主流剪辑工具。",
      },
      {
        question: "所有 TikTok 视频都能提取吗?",
        answer: "支持任意公开可访问的 TikTok 视频。私密账号或地区受限的视频无法处理。复用音频请注意版权。",
      },
    ],
    relatedTools: ["video-download", "script-timer", "character-counter"],
    ctaText: "需要 AI 一键生成爆款脚本?试试 Creatop 视频分析器",
    ctaLink: "/tools/video-analyzer",
  },
};
