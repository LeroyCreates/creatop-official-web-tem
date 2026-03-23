

# CTA 策略调整：留住用户在网站上，Chrome 插件降为辅助提及

## 现状问题

当前所有 CTA 按钮都指向 Chrome Web Store 外链，用户点击后直接离开网站。涉及 **7 个位置**：

| 位置 | 文件 | 当前行为 |
|------|------|---------|
| 1. Hero 主按钮 | `Index.tsx` L106-114 | "Start free with Chrome" → 外链 |
| 2. Navbar "Sign in" | `Navbar.tsx` L202 | → 外链 |
| 3. Navbar "Get started" | `Navbar.tsx` L207 | → 外链 |
| 4. Pricing 卡片按钮 | `Pricing.tsx` L106-114 | → 外链 |
| 5. FinalCTA 底部大按钮 | `FinalCTA.tsx` L23 | → 外链 |
| 6. Footer "Chrome extension" | `Footer.tsx` L18-26 | → 外链 |
| 7. ToolsPage / ToolDetailPage CTA | `ToolsPage.tsx` / `ToolDetailPage.tsx` | → 外链 |

## 修改方案

### 策略：主 CTA 留在站内，Chrome 插件降为次要提及

**主要 CTA（留住用户）：**
- Hero 按钮改为 **"Get started free"** → 滚动到 `#pricing` 或跳转 `/tools`
- Navbar "Get started" → 跳转 `/tools`（让用户探索工具）
- Navbar "Sign in" → 保留（Auth 阶段后接入真实登录）
- Pricing 按钮 → 保持站内行为（未来接入真实支付/注册）
- FinalCTA → 改为 **"Try our tools"** → 跳转 `/tools`

**Chrome 插件作为辅助提及：**
- Hero 区域在主按钮旁加一个次要链接："Also available as Chrome extension →"
- Footer 保留 Chrome extension 链接（不变）
- ToolDetailPage 保留 "Try in Chrome extension" 作为替代选项
- FinalCTA 下方加一行小字提及 Chrome 插件

### 具体修改

#### 1. `src/pages/Index.tsx` — Hero 按钮
- 主按钮："Get started free" → `Link to="/tools"`
- 下方加一行小字链接："Also available as a Chrome extension →" → Chrome Store 外链

#### 2. `src/components/Navbar.tsx` — 右侧按钮
- "Sign in"：暂时保留外链（Auth 阶段替换为真实登录）
- "Get started"：改为 `Link to="/tools"`
- 移动端菜单同步修改

#### 3. `src/components/Pricing.tsx` — 卡片 CTA
- 按钮改为 `Link to="/tools"`，文案不变

#### 4. `src/components/FinalCTA.tsx` — 底部 CTA
- 主按钮改为 "Explore tools" → `Link to="/tools"`
- 下方加小字："Prefer a browser extension? Get it on Chrome Web Store →"

#### 5. `src/pages/ToolsPage.tsx` — 底部 CTA section
- 保留 Chrome 插件提及，但改为次要位置
- 主 CTA 改为 "Coming soon — Sign up for early access"（或暂时保留现状）

#### 6. `src/pages/ToolDetailPage.tsx`
- 保留 Chrome 插件 CTA 作为 "Available now in Chrome extension"
- 加一个 "Notify me when web version launches" 的占位按钮

#### 7. `src/components/Footer.tsx`
- Chrome extension 链接保留不变（适合放在页脚）
- 加一个 "Tools" 链接到 `/tools`

## 文件变更

| 操作 | 文件 |
|------|------|
| 修改 | `src/pages/Index.tsx` — Hero CTA 改为站内 + Chrome 小字 |
| 修改 | `src/components/Navbar.tsx` — "Get started" 改为站内链接 |
| 修改 | `src/components/Pricing.tsx` — CTA 按钮改为站内 |
| 修改 | `src/components/FinalCTA.tsx` — 主 CTA 站内 + Chrome 辅助 |
| 修改 | `src/pages/ToolsPage.tsx` — 调整 CTA 优先级 |
| 修改 | `src/pages/ToolDetailPage.tsx` — 加 "notify me" 占位 |
| 修改 | `src/components/Footer.tsx` — 加 Tools 链接 |

