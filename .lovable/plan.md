

# 统一导航方案：所有工具相关页面使用侧边栏布局

## 问题
当前导航不一致：
- `/tools` (工具列表) → 顶部 Navbar
- `/tools/:slug` (工具详情) → 顶部 Navbar
- `/tools/:slug/use` (工作台) → 左侧 Sidebar
- `/blog`, `/guides` 等内容页 → 顶部 Navbar

用户在工具页面之间跳转时，导航一会在上面一会在左边，体验割裂。

## 方案

**将 `/tools` 和 `/tools/:slug` 合并进侧边栏布局**，让所有工具相关路径共享同一个壳：

```text
路由统一：
/tools              → 侧边栏布局 + 默认显示第一个工具面板（video-analyzer）
/tools/:slug        → 侧边栏布局 + 对应工具面板（不再是独立详情页）
/tools/:slug/use    → 保持不变（或重定向到 /tools/:slug）

营销/内容页保持顶部 Navbar 不变：
/, /blog, /guides, /templates 等 → 顶部 Navbar + Footer
```

### 具体改动

**1. 修改路由 (`src/App.tsx`)**
- `/tools` 和 `/tools/:slug` 都指向 `ToolWorkspacePage`
- 移除 `ToolsPage` 和 `ToolDetailPage` 的路由（或将它们重定向）
- `/tools/:slug/use` 重定向到 `/tools/:slug`

**2. 更新 `ToolWorkspacePage.tsx`**
- 从 URL params 的 `slug` 读取当前工具 tab，而非仅从内部 state
- 访问 `/tools` 时默认激活 `video-analyzer`
- 侧边栏点击工具时，`navigate('/tools/script-generator')` 更新 URL
- 去掉未登录时的旧 Navbar 布局，统一使用侧边栏（未登录展示登录提示在内容区）

**3. 内容页（Blog、Guides 等）保持不变**
- 这些页面继续使用顶部 Navbar + Footer
- 侧边栏的 Resources 链接跳转到这些独立页面（短期策略不变）

### 结果

| 路径 | 布局 |
|------|------|
| `/` | 顶部 Navbar（营销首页） |
| `/tools`, `/tools/:slug` | 左侧 Sidebar（工作台） |
| `/blog`, `/guides`, `/settings` 等 | 顶部 Navbar |

### 文件改动

| 文件 | 改动 |
|------|------|
| `src/App.tsx` | 路由合并：`/tools` 和 `/tools/:slug` → `ToolWorkspacePage`；移除 ToolsPage/ToolDetailPage 引用 |
| `src/pages/ToolWorkspacePage.tsx` | 从 URL slug 同步 activeTab；`/tools` 默认跳 video-analyzer；未登录状态改为内容区内登录卡片（不用 Navbar） |

