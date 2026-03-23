

# 导航栏重构方案：参考顶级产品的信息架构

## 现状分析

当前导航：`Logo | Product | Blog | Guides | Templates | [View pricing] [Start free]`

问题：层级扁平，所有内容并列，缺少工具入口和登录入口，移动端没有汉堡菜单。

## 竞品参考与设计思路

参考 Manus、Jasper、Copy.ai、Notion 等产品的导航模式，采用**分组 + 下拉菜单**的结构：

```text
┌─────────────────────────────────────────────────────────────────────┐
│  Logo Creatop.ai  │  Home  │  Tools ▾  │  Resources ▾  │  Pricing  │  [Sign in]  [Get started]  │
└─────────────────────────────────────────────────────────────────────┘

Mobile (< lg):
┌───────────────────────────────────┐
│  Logo Creatop.ai       [☰ Menu]  │
└───────────────────────────────────┘
  → Sheet slides out with all items
```

### 各 Tab 定义

| Tab | 类型 | 内容 |
|-----|------|------|
| **Home** | 链接 → `/` | 产品介绍主页（保持不变） |
| **Tools** | 下拉菜单 | Video Analyzer、Script Generator、Deep Chat（Phase 1 显示为 "Coming soon"，Phase 2 接入真实功能） |
| **Resources** | 下拉菜单 | Blog (`/blog`)、Guides (`/guides`)、Templates (`/templates`) |
| **Pricing** | 锚点链接 | 滚动到首页 `#pricing` |
| **Sign in** | 按钮（outline） | Phase 1 跳转 Chrome Store 或弹出登录 Modal（Auth 接入后） |
| **Get started** | 按钮（primary） | → Chrome Web Store 链接 |

### Tools 下拉菜单设计

采用类似 Notion/Linear 的 Mega Menu 风格，每个工具带图标 + 一句话描述：

```text
┌─────────────────────────────────────┐
│  🔍 Video Analyzer                  │
│  Decode winning patterns from any   │
│  TikTok video                       │
│                                     │
│  📝 Script Generator                │
│  Turn insights into shoot-ready     │
│  scripts in seconds                 │
│                                     │
│  💬 Deep Chat                       │
│  AI assistant for content strategy  │
│  questions                          │
└─────────────────────────────────────┘
```

Phase 1：点击每个工具项显示 "Coming soon" 提示或跳转到对应的 placeholder 页面。
Phase 2：接入真实功能，登录后可直接使用。

## 实施内容

### 1. 重构 Navbar 组件
- 用 Radix NavigationMenu 或自定义下拉实现 Tools / Resources 菜单
- 添加移动端 Sheet 汉堡菜单（已有 shadcn Sheet 组件）
- 右侧改为 `Sign in`（outline）+ `Get started`（primary）

### 2. 新增 Tools Placeholder 页面
- 创建 `/tools` 列表页和 `/tools/video-analyzer`、`/tools/script-generator`、`/tools/deep-chat` 占位页
- 简洁的 "Coming soon" 设计，带功能预告和 CTA 引导安装插件

### 3. 路由更新
- `App.tsx` 添加 `/tools`、`/tools/:slug` 路由

### 4. 移动端适配
- `< lg` 断点显示汉堡菜单图标
- Sheet 组件展开后，Tools / Resources 以手风琴形式展开子项

## 文件变更

| 操作 | 文件 |
|------|------|
| 重写 | `src/components/Navbar.tsx` — 新导航结构 + 下拉 + 移动端 |
| 创建 | `src/pages/ToolsPage.tsx` — Tools 列表页 |
| 创建 | `src/pages/ToolDetailPage.tsx` — 单个工具占位页 |
| 修改 | `src/App.tsx` — 添加 tools 路由 |

