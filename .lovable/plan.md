

# 导航栏重构 + Tools 页面（纯增量，零删除）

## 现有资源清单 — 全部保留

| 现有路由 | 页面 | 状态 |
|---------|------|------|
| `/` | Index.tsx — 产品主页（Hero、社会证明、用例、工作流、Features、Pricing、FAQ、CTA） | 不动 |
| `/blog` | CollectionPage — 博客列表 | 不动 |
| `/blog/:slug` | ContentArticlePage — 博客文章 | 不动 |
| `/guides` | CollectionPage — 指南列表 | 不动 |
| `/guides/:slug` | ContentArticlePage — 指南文章 | 不动 |
| `/templates` | CollectionPage — 模板列表 | 不动 |
| `/templates/:slug` | ContentArticlePage — 模板文章 | 不动 |
| `/privacy` | Privacy — 隐私政策 | 不动 |
| `/pay-msg/*` | 支付结果页 | 不动 |

**现有组件全部保留**：Navbar.tsx（在原基础上扩展）、Footer、SEOHead、Features、FAQ、Pricing、FinalCTA、Hero 等所有组件都不删除。

## 修改内容（仅添加 / 扩展）

### 1. 扩展 Navbar.tsx
在现有 Navbar 基础上**增加**以下内容，不删除任何现有导航项：

**Desktop（lg+）导航结构变为：**
```
Logo | Home | Tools▾ | Resources▾ | Pricing | [Sign in] [Get started]
```

- **Home**：链接到 `/`（替代原来的 `Product` 锚点，因为首页就是产品页）
- **Tools▾**：新增下拉菜单，含 Video Analyzer、Script Generator、Deep Chat 三项，各带图标和一句话描述
- **Resources▾**：新增下拉菜单，整合现有的 Blog (`/blog`)、Guides (`/guides`)、Templates (`/templates`)
- **Pricing**：锚点到 `#pricing`（复用现有 `handleAnchorClick` 逻辑）
- **Sign in**：outline 按钮（Phase 1 暂链到 Chrome Store，Auth 阶段后改为登录 Modal）
- **Get started**：primary 按钮 → Chrome Web Store（复用现有链接）

**Mobile（< lg）**：新增汉堡菜单图标，点击打开 Sheet，Tools / Resources 用手风琴展开子项。

### 2. 新增 Tools 列表页
- 创建 `src/pages/ToolsPage.tsx`
- 路由：`/tools`
- 展示三个工具卡片：Video Analyzer、Script Generator、Deep Chat
- 每个卡片带功能预告描述 + "Coming soon" 标签 + CTA 引导安装插件

### 3. 新增 Tool 详情占位页
- 创建 `src/pages/ToolDetailPage.tsx`
- 路由：`/tools/:slug`（slug 为 `video-analyzer`、`script-generator`、`deep-chat`）
- 简洁设计：工具名称、功能说明、"Coming soon — 目前可通过 Chrome 插件使用" + 安装按钮

### 4. App.tsx 添加路由（纯增加）
在现有路由列表中新增两行：
```
/tools → ToolsPage
/tools/:slug → ToolDetailPage
```
所有现有路由保持原位不变。

## 文件变更汇总

| 操作 | 文件 | 说明 |
|------|------|------|
| **修改** | `src/components/Navbar.tsx` | 在现有代码基础上扩展：加下拉菜单、汉堡菜单、按钮文案调整 |
| **创建** | `src/pages/ToolsPage.tsx` | 新文件 |
| **创建** | `src/pages/ToolDetailPage.tsx` | 新文件 |
| **修改** | `src/App.tsx` | 新增 2 行路由，不动现有路由 |

零删除，零破坏。

