

# Tools 页面重设计：动态 "How it works" + 完整产品展示

## 核心改动

你说得对——"How it works" 应该随工具切换而变化，因为每个工具的使用流程完全不同。

## 每个工具的 3 步流程

| 工具 | Step 1 | Step 2 | Step 3 |
|------|--------|--------|--------|
| Video Analyzer | Paste any TikTok URL | AI breaks down hooks, pacing & style | Get actionable insights to replicate |
| Script Generator | Describe your niche & topic | AI generates hook + body + CTA | Get a shoot-ready script in seconds |
| Deep Chat | Ask any TikTok strategy question | AI analyzes trends & best practices | Get personalized growth advice |
| Banned Words | Paste your script or caption | AI scans against banned word database | Get safe alternatives instantly |

## 页面结构

```text
┌─────────────────────────────────────────────┐
│  Hero: badge + h1 + subtitle                │
├─────────────────────────────────────────────┤
│  Tool selector (4 icons, horizontal)        │
├─────────────────────────────────────────────┤
│  Preview card (current: info + highlights)  │
├─────────────────────────────────────────────┤
│  ↕ How it works (3 steps, 随选中工具变化)    │
│  Step 1 → Step 2 → Step 3                  │
│  (icons + 文字，带连接线/箭头)               │
├─────────────────────────────────────────────┤
│  Chrome extension 小字                      │
└─────────────────────────────────────────────┘
```

当用户点击不同工具 tab 时，预览卡 **和** "How it works" 区域同时切换动画更新。

## 文件变更

| 操作 | 文件 | 说明 |
|------|------|------|
| 修改 | `src/pages/ToolsPage.tsx` | tools 数据增加 `steps` 字段；在预览卡下方新增动态 "How it works" 三步区域，跟随 `selectedIndex` 切换 |

单文件修改，其他不动。

