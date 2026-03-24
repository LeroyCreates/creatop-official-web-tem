

# ToolsPage 按钮直接跳转工作台

## 改动

### `src/pages/ToolsPage.tsx`
- 第 194-198 行：把 "Learn more" 按钮改为 "Try Now"，链接从 `/tools/${selected.slug}` 改为 `/tools/${selected.slug}/use`
- 图标从 `ArrowRight` 改为 `Sparkles`

就一处改动，非常简单。ToolDetailPage 保留不变（SEO 和搜索引擎入口仍需要），只是主入口不再经过它。

## 文件变更

| 文件 | 改动 |
|------|------|
| `src/pages/ToolsPage.tsx` | 按钮文案改 "Try Now"，链接跳 `/tools/:slug/use` |

