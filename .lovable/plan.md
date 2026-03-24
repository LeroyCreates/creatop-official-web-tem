

# Navbar 工具按钮直接跳转工作台

## 问题
截图中 Navbar 下拉菜单里的四个工具按钮（Video Analyzer、Script Generator、Deep Chat、Banned Words Checker）当前跳转到 `/tools/:slug`（介绍页），而非 `/tools/:slug/use`（工作台）。应与 ToolsPage 的 "Try Now" 保持一致。

## 改动

### `src/components/Navbar.tsx`
两处链接修改：
1. **桌面端下拉菜单**（约第 136 行）：`/tools/${item.slug}` → `/tools/${item.slug}/use`
2. **移动端侧边栏**（约第 279 行）：同上

同时可在每个工具描述后面或工作台页面顶部加一句操作提示（如 "Paste a TikTok URL to start"），让用户进入后立刻知道该做什么。

### `src/pages/ToolWorkspacePage.tsx`
在每个工具面板顶部已有标题和描述区域，补充一行简短操作提示文字：
- Video Analyzer: "Paste a TikTok video URL below to get started"
- Script Generator: "Fill in your product details and generate a script"
- Deep Chat: "Ask any content strategy question below"
- Banned Words: "Paste your text to scan for restricted words"

## 文件变更

| 文件 | 改动 |
|------|------|
| `src/components/Navbar.tsx` | 两处链接路径加 `/use` 后缀 |
| `src/pages/ToolWorkspacePage.tsx` | 每个面板顶部加操作提示文字 |

