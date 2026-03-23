

# Tools 页面升级：添加违禁词检测 + 工作台风格重设计

## 两个需求

1. **添加第 4 个工具**：Banned Words Checker（违禁词检测）
2. **重设计 Tools 页面**：从简单列表升级为类似 Genspark/Manus 的"工作台入口"风格

## 竞品分析总结

| 产品 | 风格 | 值得借鉴 |
|------|------|---------|
| Manus | 极简中心输入框 + 底部快捷操作 chips | 清爽、聚焦、行动导向 |
| Genspark | 水平工具图标行 + 中心输入 | 工具一目了然，点击即用 |
| VidIQ | Feature tabs + 实机截图预览 | 用 tab 切换展示不同工具能力 |

## 设计方案：工作台入口页

```text
┌─────────────────────────────────────────────────┐
│              Navbar                             │
├─────────────────────────────────────────────────┤
│                                                 │
│     Your TikTok Creator Workspace               │
│     All the AI tools you need, in one place.    │
│                                                 │
│  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐        │
│  │ 🔍   │  │ 📝   │  │ 💬   │  │ 🚫   │        │
│  │Video │  │Script│  │Deep  │  │Banned│        │
│  │Analyz│  │Gener.│  │Chat  │  │Words │        │
│  └──────┘  └──────┘  └──────┘  └──────┘        │
│        (horizontal icon row, clickable)         │
│                                                 │
│  ┌─────────────────────────────────────────┐    │
│  │  Selected Tool Preview Area             │    │
│  │  - 工具名 + tagline                     │    │
│  │  - 功能亮点 (3-4 bullet points)         │    │
│  │  - [Try it →] 或 [Coming soon]          │    │
│  └─────────────────────────────────────────┘    │
│                                                 │
│  Also available as Chrome extension →           │
│                                                 │
├─────────────────────────────────────────────────┤
│              Footer                             │
└─────────────────────────────────────────────────┘
```

点击顶部工具图标 → 下方预览区域切换显示该工具的详情（类似 VidIQ 的 tab 切换效果），无需跳转页面。点击 "Learn more →" 才进入 `/tools/:slug` 详情页。

## 具体修改

### 1. `src/pages/ToolsPage.tsx` — 重写
- 添加 Banned Words Checker（icon: `ShieldAlert`，slug: `banned-words`）
- 顶部水平工具选择行（4 个图标 + 标签）
- 下方动态预览区：选中工具的详情 + 功能点 + CTA
- 默认选中第一个工具
- 移动端：工具行横向滚动或 2x2 网格

### 2. `src/pages/ToolDetailPage.tsx` — 添加 banned-words 数据
- 在 `toolData` 中添加 `banned-words` 条目

### 3. `src/components/Navbar.tsx` — Tools 下拉添加第 4 项
- `toolItems` 数组增加 Banned Words Checker

### 4. `src/App.tsx` — 无需改动（路由已通配 `/tools/:slug`）

## 文件变更

| 操作 | 文件 |
|------|------|
| 重写 | `src/pages/ToolsPage.tsx` — 工作台风格 + 4 工具 |
| 修改 | `src/pages/ToolDetailPage.tsx` — 添加 banned-words 数据 |
| 修改 | `src/components/Navbar.tsx` — 下拉菜单加第 4 项 |

