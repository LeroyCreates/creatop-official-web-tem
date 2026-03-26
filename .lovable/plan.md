

# 首页优化建议（中文详解）

## 关于 "Use Cases" 区块

当前页面第 179-207 行的 **Use Cases** 区块长这样：

- 标题："Built for teams shipping weekly content."
- 三张卡片：**TikTok Shop sellers** / **Creators & affiliates** / **UGC & growth teams**
- 每张卡片一个图标 + 一句描述

**问题**：这个区块和 Hero 副标题（"for high-output growth teams"）、Features 区块（展示具体功能）信息高度重复。用户看完 Hero 已经知道"这是给谁用的"，再看三张卡片重复同样的信息，没有新增说服力。

---

## 优化建议（按优先级排序）

### 建议 1：删除 Use Cases，把"谁适用"融入 Hero

- 删除整个 Use Cases 区块（~30 行代码 + 数据数组）
- 在 Hero 副标题里用一行简洁文案点明三类用户，例如："For TikTok Shop sellers, creators, and UGC teams"
- **收益**：减少一整屏滚动，页面更紧凑，转化路径更短

### 建议 2：调整区块顺序，优化说服逻辑

当前顺序：Hero → Stats → Resources → Features → Use Cases → How it Works → Testimonials → Pricing → FAQ → CTA

建议改为：
```text
Hero（价值主张 + CTA）
  ↓
Stats（数据背书）
  ↓
Features（产品能力展示——核心卖点）
  ↓
How it Works（3 步流程——降低使用门槛）
  ↓
Testimonials（用户证言——建立信任）
  ↓
Pricing（定价）
  ↓
Content Resources（学习资料——承接未转化用户）
  ↓
FAQ
  ↓
Final CTA
```
- **关键变化**：Content Resources 从"Stats 下方"移到"Pricing 下方"。逻辑是：看完定价没下单的人，给他们学习资料作为软着陆，而不是一上来就分散注意力。

### 建议 3：Testimonials 区块增加可信度

当前只有 2 条评价，且名字太简单（"Alex"、"Sarah"），看起来像假的。建议：
- 姓名改为更真实的格式（如 "Alex T." / "Sarah M."）
- 考虑后续增加第 3 条评价（比如一个 agency/团队视角）
- 这个改动很小，可以顺手做

### 建议 4：How it Works 和 Features 去重

Features 展示了 4 个功能（分析、脚本、安全检查、素材库），How it Works 展示了 3 步流程（找角度 → 生成脚本 → 迭代）。两者有重叠感。建议：
- 保留两者，但让 How it Works 更聚焦于**工作流**而非功能描述
- 可以给 How it Works 加一个连接线/箭头的视觉设计，强调"流程感"，和 Features 的"功能卡片感"拉开差异

### 建议 5：移动端体验优化

- Hero 区域的插图在手机上占据大量空间，可以在移动端缩小或隐藏
- Testimonials 的两列卡片在手机上变单列时过长，可以精简文案长度

---

## 实施范围

| 文件 | 改动 |
|------|------|
| `src/pages/Index.tsx` | 删除 useCases 数据和 JSX；移动 Content Resources 到 Pricing 下方；清理无用 import；调整 testimonial 名字 |

改动集中在一个文件，约 40 行删除 + 20 行移动。

