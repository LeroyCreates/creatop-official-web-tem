/**
 * Violation Detection Constants — aligned with Creatop Extension
 * 8-category detection system with Chinese advertising law compliance
 */

export interface ViolationCategory {
  id: string;
  nameZh: string;
  nameEn: string;
  defaultSeverity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  examples: string[];
  legalBasis?: string;
}

export const VIOLATION_CATEGORIES: ViolationCategory[] = [
  {
    id: 'absolute_claims',
    nameZh: '绝对化用语',
    nameEn: 'Absolute Claims',
    defaultSeverity: 'critical',
    description: 'Superlative or absolute claims that violate advertising regulations',
    examples: ['最好的', '第一', '唯一', '100%', '全网最低', '绝对', '顶级', '极致', '完美', '万能'],
    legalBasis: '《中华人民共和国广告法》第九条第三项',
  },
  {
    id: 'medical_health',
    nameZh: '医疗健康宣称',
    nameEn: 'Medical/Health Claims',
    defaultSeverity: 'critical',
    description: 'Unsubstantiated health or medical claims',
    examples: ['治疗', '治愈', '药到病除', '根治', '祛痘', '减肥', '美白', '抗癌', '降血压', '排毒'],
    legalBasis: '《广告法》第十七条、第十八条',
  },
  {
    id: 'explicit_content',
    nameZh: '色情低俗内容',
    nameEn: 'Explicit Content',
    defaultSeverity: 'critical',
    description: 'Sexually explicit, obscene, or vulgar content',
    examples: ['淫秽', '色情', '约炮', '裸体', '性交'],
    legalBasis: 'TikTok Community Guidelines - Sexual Content',
  },
  {
    id: 'fraud_deception',
    nameZh: '欺诈虚假宣传',
    nameEn: 'Fraud/Deception',
    defaultSeverity: 'critical',
    description: 'Deceptive claims, fake urgency, or misleading information',
    examples: ['秒杀', '抢爆', '免费领取', '不买后悔', '虚假原价', '限量抢购', '厂家直销', '零风险'],
    legalBasis: '《广告法》第四条、第二十八条',
  },
  {
    id: 'hate_discrimination',
    nameZh: '歧视不文明用语',
    nameEn: 'Hate/Discrimination',
    defaultSeverity: 'medium',
    description: 'Discriminatory, racist, or uncivil language',
    examples: ['SB', '屌丝', '黑鬼', '穷逼', '残废', '智障', '低端人口'],
    legalBasis: 'TikTok Community Guidelines - Hate Speech',
  },
  {
    id: 'superstition',
    nameZh: '封建迷信',
    nameEn: 'Superstition',
    defaultSeverity: 'medium',
    description: 'Superstitious claims or pseudo-scientific content',
    examples: ['算命', '占卜', '转运', '风水改命', '开光', '驱邪', '灵丹妙药'],
    legalBasis: '《广告法》第九条第八项',
  },
  {
    id: 'authority_claims',
    nameZh: '权威冒充',
    nameEn: 'Authority Claims',
    defaultSeverity: 'critical',
    description: 'False claims of government or official endorsement',
    examples: ['国家机构推荐', '官方认证', '政府特供', 'CCTV推荐', '国家级', '军队特供', '领导人推荐'],
    legalBasis: '《广告法》第九条第二项',
  },
  {
    id: 'time_pressure',
    nameZh: '紧迫营销',
    nameEn: 'Time Pressure',
    defaultSeverity: 'medium',
    description: 'Deceptive urgency or artificial scarcity tactics',
    examples: ['随时结束', '仅此一次', '最后一天', '名额有限', '过时不候', '倒计时', '错过再等一年'],
    legalBasis: '《广告法》第四条',
  },
];

export const CATEGORY_SEVERITY_MAP: Record<string, string> = Object.fromEntries(
  VIOLATION_CATEGORIES.map(c => [c.id, c.defaultSeverity])
);

export const SEVERITY_THEMES = {
  critical: { color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-950/30', border: 'border-red-200 dark:border-red-800', label: 'Critical' },
  high: { color: 'text-orange-600', bg: 'bg-orange-50 dark:bg-orange-950/30', border: 'border-orange-200 dark:border-orange-800', label: 'High' },
  medium: { color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-950/30', border: 'border-yellow-200 dark:border-yellow-800', label: 'Warning' },
  low: { color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-950/30', border: 'border-blue-200 dark:border-blue-800', label: 'Info' },
} as const;

/** Platform-specific rule sets */
export type PlatformRuleSet = 'tiktok' | 'douyin' | 'xiaohongshu' | 'general';

export const PLATFORM_RULES: Record<PlatformRuleSet, { name: string; extraCategories: string[] }> = {
  tiktok: { name: 'TikTok', extraCategories: ['community_guidelines'] },
  douyin: { name: '抖音', extraCategories: ['advertising_law', 'content_review'] },
  xiaohongshu: { name: '小红书', extraCategories: ['advertising_law', 'content_review'] },
  general: { name: 'General', extraCategories: [] },
};

/**
 * Build the full violation detection prompt for Gemini
 */
export function buildViolationDetectionPrompt(
  text: string,
  locale: string = 'en-US',
  platform: PlatformRuleSet = 'general'
): string {
  const isZh = locale.startsWith('zh');
  const categoryList = VIOLATION_CATEGORIES.map(
    c => `${c.id}: ${isZh ? c.nameZh : c.nameEn} (${c.defaultSeverity}) — e.g. ${c.examples.slice(0, 4).join(', ')}${c.legalBasis ? ` [${c.legalBasis}]` : ''}`
  ).join('\n');

  const platformNote = platform !== 'general'
    ? (isZh
        ? `\n\n注意：此内容将发布在${PLATFORM_RULES[platform].name}平台，请额外关注该平台的特定规则。`
        : `\n\nNote: This content is for ${PLATFORM_RULES[platform].name}. Apply platform-specific rules accordingly.`)
    : '';

  return `${isZh
    ? '你是TikTok/抖音专业内容合规检测专家，精通中国《广告法》和各平台社区规范。请对以下文本进行全面合规检测。'
    : 'You are a professional TikTok content compliance expert with expertise in advertising regulations and platform community guidelines. Perform comprehensive compliance scanning on the following text.'}
${platformNote}

${isZh ? '## 检测类别（8类）' : '## Detection Categories (8 types)'}
${categoryList}

${isZh ? '## 待检测文本' : '## Text to Scan'}
"""
${text}
"""

${isZh ? '## 输出格式（严格JSON）' : '## Output Format (Strict JSON)'}

{
  "status": "clean" | "violations_found",
  "violations": [
    {
      "word": "${isZh ? '违规词/短语' : 'banned word/phrase'}",
      "severity": "critical" | "high" | "medium" | "low",
      "category": "${isZh ? '类别ID（如 absolute_claims）' : 'category ID (e.g. absolute_claims)'}",
      "confidence": 0.95,
      "position": { "start": 0, "end": 5 },
      "reason": "${isZh ? '违规原因说明' : 'reason for violation'}",
      "suggestion": "${isZh ? '安全替代建议' : 'safe alternative suggestion'}",
      "replacement": "${isZh ? '直接替换文本' : 'direct replacement text'}",
      "context": "${isZh ? '违规词所在上下文' : 'surrounding context'}"
    }
  ],
  "summary": {
    "totalViolations": 0,
    "criticalCount": 0,
    "highCount": 0,
    "mediumCount": 0,
    "lowCount": 0,
    "overallRisk": "low" | "medium" | "high" | "critical",
    "complianceScore": 100,
    "categoryBreakdown": {
      "absolute_claims": 0,
      "medical_health": 0,
      "explicit_content": 0,
      "fraud_deception": 0,
      "hate_discrimination": 0,
      "superstition": 0,
      "authority_claims": 0,
      "time_pressure": 0
    }
  },
  "suggestions": [
    "${isZh ? '整体优化建议1' : 'General optimization suggestion 1'}",
    "${isZh ? '整体优化建议2' : 'General optimization suggestion 2'}"
  ]
}

${isZh ? `## 检测要求
1. **位置追踪**：position 的 start/end 为字符索引（从0开始），必须精确对应原文
2. **置信度评分**：confidence 为 0-1 浮点数，反映判断确信程度
3. **逐词替换**：replacement 字段提供可直接替换的安全文本
4. **法律依据**：对于违反广告法的内容，reason 中引用具体法条
5. **分类精确**：category 必须使用上述8个类别ID之一
6. **无遗漏**：逐字逐句检测，不放过任何潜在违规
7. 如果没有违规内容，status 为 "clean"，violations 为空数组`
  : `## Detection Requirements
1. **Position tracking**: position start/end are character indices (0-based), must match source text exactly
2. **Confidence scoring**: confidence is a 0-1 float reflecting certainty
3. **Direct replacement**: replacement field provides safe text for direct substitution
4. **Legal basis**: For advertising law violations, cite specific regulations in reason
5. **Precise categorization**: category must be one of the 8 category IDs above
6. **No omissions**: Scan every word and phrase thoroughly
7. If no violations found, set status to "clean" with empty violations array`}`;
}
