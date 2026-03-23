

# Tools Collection 页面：统一工具入口

## 目标

将 `/tools` 页面从"工具选择器 + 预览卡"升级为一个完整的 **Tools Collection 页面**，让所有 4 个工具以卡片网格形式一览无余，每张卡片直接展示工具核心信息 + 进入详情的入口。作为后续所有新工具的统一展示页。

## 设计方案

```text
┌─────────────────────────────────────────────────┐
│  Navbar                                         │
├─────────────────────────────────────────────────┤
│                                                 │
│  badge: Your AI Toolkit                         │
│  h1: Tools for TikTok Creators                  │
│  subtitle: 一句话描述                            │
│                                                 │
│  ┌──────────────┐  ┌──────────────┐             │
│  │ icon gradient │  │ icon gradient │             │
│  │ Video Analyzer│  │ Script Gen.  │             │
│  │ tagline       │  │ tagline       │             │
│  │ 4 features ✓  │  │ 4 features ✓  │             │
│  │ [Learn more →]│  │ [Learn more →]│             │
│  └──────────────┘  └──────────────┘             │
│  ┌──────────────┐  ┌──────────────┐             │
│  │ Deep Chat     │  │ Banned Words  │             │
│  │ ...           │  │ ...           │             │
│  └──────────────┘  └──────────────┘             │
│                                                 │
│  Chrome extension 小字提及                       │
│                                                 │
│  Footer                                         │
└─────────────────────────────────────────────────┘
```

- **2×2 网格**（桌面端），移动端单列堆叠
- 每张卡片：渐变图标 + 标题 + tagline + 4 个 feature bullets + "Learn more →" 按钮
- 页面底部保留 Chrome 插件次要提及
- 移除原来的 tab 切换交互（所有工具同时可见更直观）

## 文件变更

| 操作 | 文件 | 说明 |
|------|------|------|
| 重写 | `src/pages/ToolsPage.tsx` | 从 tab 切换改为卡片网格 Collection |

其他文件不变。路由、Navbar、ToolDetailPage 均保持现状。

