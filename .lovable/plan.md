

# 移动端适配优化 — Tools 相关页面

## 问题

ToolsPage、ToolDetailPage、ToolWorkspacePage 在移动端体验不佳：工具选择器按钮过小、表单输入区域拥挤、聊天面板高度不足、卡片间距/字体未针对小屏调整。

## 改动方案

### 1. ToolsPage（`src/pages/ToolsPage.tsx`）
- **工具选择器**：移动端改为横向滚动条（`overflow-x-auto`），每个按钮固定宽度，避免换行挤压
- **Hero 区域**：减小移动端标题字号（`text-3xl` → `text-2xl`），减少 padding
- **预览卡片**：移动端取消 grid 分栏，信息区和 highlights 垂直堆叠，减少内边距
- **How it works**：移动端改为纵向排列，步骤之间加连接线

### 2. ToolDetailPage（`src/pages/ToolDetailPage.tsx`）
- 减小移动端 hero padding 和标题字号
- 功能列表卡片增加触摸友好间距
- CTA 按钮全宽（`w-full sm:w-auto`）

### 3. ToolWorkspacePage（`src/pages/ToolWorkspacePage.tsx`）
- **Video Analyzer**：输入框和按钮移动端垂直堆叠，按钮全宽；性能数据 `grid-cols-4` → `grid-cols-2`
- **Script Generator**：表单字段移动端单列；按钮全宽
- **Deep Chat**：聊天区域移动端高度改为 `h-[calc(100dvh-200px)]`，消息气泡最大宽度增加到 90%，输入框区域固定在底部
- **Banned Words**：textarea 和按钮全宽；违规项卡片内部垂直排列
- **整体**：容器 `px-4` → `px-3` 在小屏，减少 header 间距

## 文件变更

| 文件 | 改动 |
|------|------|
| `src/pages/ToolsPage.tsx` | 工具选择器横向滚动、响应式字号和间距 |
| `src/pages/ToolDetailPage.tsx` | 响应式 padding/字号、全宽 CTA 按钮 |
| `src/pages/ToolWorkspacePage.tsx` | 四个面板移动端布局优化、Deep Chat 全屏高度体验 |

