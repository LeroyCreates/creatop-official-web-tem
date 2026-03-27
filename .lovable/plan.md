

# 方案：主页保持不变 + `/tools` 直接进入新版工作台

## 核心思路

用户进入 Creatop 看到的仍然是当前营销主页（`/`），但通过 Navbar 的 "Tools" 或 "Get Started" 可以一键切换到带侧边栏的工具工作台。

## 改动

### 1. 路由统一（`src/App.tsx`）

- **`/tools` 直接渲染 `ToolWorkspacePage`**（而非旧的 `ToolsPage`）
- 删除 `/tools/:slug/use` 路由，合并为 `/tools/:slug?`（slug 可选，默认 video-analyzer）
- 保留 `/tools/:slug` 也指向 `ToolWorkspacePage`
- 删除 `ToolsPage` 和 `ToolDetailPage` 的引用

```
/              → Index（营销主页，不变）
/tools         → ToolWorkspacePage（默认 video-analyzer）
/tools/:slug   → ToolWorkspacePage（指定工具）
```

### 2. ToolWorkspacePage 适配（`src/pages/ToolWorkspacePage.tsx`）

- 去掉对 `/use` 后缀的依赖，`navigate` 改为 `/tools/${key}`
- `useParams` 的 slug 直接作为 tab key，不再需要 `/tools/:slug/use` 格式

### 3. Navbar 链接更新（`src/components/Navbar.tsx`）

- 工具项的链接从 `/tools/:slug/use` 改为 `/tools/:slug`
- "Get Started" CTA 指向 `/tools`

### 4. WorkspaceSidebar 链接更新（`src/components/WorkspaceSidebar.tsx`）

- 工具项导航路径同步改为 `/tools/${key}`

### 涉及文件

| 文件 | 改动 |
|------|------|
| `src/App.tsx` | `/tools` 和 `/tools/:slug` 都渲染 `ToolWorkspacePage`；移除 `ToolsPage`、`ToolDetailPage` 引用 |
| `src/pages/ToolWorkspacePage.tsx` | navigate 路径去掉 `/use` 后缀 |
| `src/components/Navbar.tsx` | 工具链接改为 `/tools/:slug` |
| `src/components/WorkspaceSidebar.tsx` | 工具导航路径同步 |

