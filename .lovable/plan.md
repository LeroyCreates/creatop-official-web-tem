

# 方案：修复构建错误 + 重设计 Tools 工作台（保留 Resources & Pricing 入口）

## 一、修复构建错误

**文件**：`src/services/excelExportService.ts` 第 76 行

将 `typeof STYLES.dataValue` 改为宽泛类型，解决 `horizontal: "center"` 与 `"left"` 不兼容的问题：

```typescript
function applyStyle(cell: ExcelJS.Cell, style: Record<string, any>, border = BORDER) {
```

---

## 二、Tools 工作台重设计

### 关于 Resources 和 Pricing 的处理

当 Tools 页面未来升级为主页时，Resources 和 Pricing 不会丢失，而是整合进工作台的导航体系中：

```text
桌面端侧边栏结构：
┌─────────────────┐
│  Creatop Logo   │
│  ═══════════════│
│  TOOLS          │  ← 分组标题
│  ● Analyze      │
│  ○ Script       │
│  ○ Chat         │
│  ○ Check        │
│  ═══════════════│
│  RESOURCES      │  ← 分组标题
│  ○ Blog         │
│  ○ Guides       │
│  ○ Templates    │
│  ○ Compare      │
│  ○ Examples     │
│  ═══════════════│
│  ○ Pricing      │  ← 底部固定项
│  ○ Settings     │
│  ───────────────│
│  [User Avatar]  │
└─────────────────┘
```

### 具体策略

1. **Resources** — 侧边栏中作为独立分组，点击后在右侧内容区打开对应页面（通过 React Router 嵌套路由），不跳离工作台
2. **Pricing** — 放在侧边栏底部固定位置，与 Settings 并列，点击弹出 Pricing 弹窗或在内容区展示
3. **移动端** — Resources 和 Pricing 放入汉堡菜单的折叠分组中，核心工具仍用水平 tab 栏

### 短期 vs 长期的过渡

| 阶段 | 首页 | Tools 页 |
|------|------|----------|
| 短期（现在） | Index.tsx（营销页） | /tools — 工作台，侧边栏含 Resources/Pricing 链接（跳转到独立页面） |
| 长期（工具完善后） | Tools 页成为首页 | Resources 在工作台内嵌套渲染；Pricing 改为弹窗 |

短期实现时，Resources 和 Pricing 的侧边栏项使用 `<Link>` 跳转到现有页面，不需要重写这些页面。长期升级时只需把路由改为嵌套即可。

### 实施文件

| 文件 | 改动 |
|------|------|
| `src/services/excelExportService.ts` | `applyStyle` 参数类型拓宽 |
| `src/pages/ToolWorkspacePage.tsx` | 引入 SidebarProvider 布局；TABS 扩展为含 category 分组（tools / resources / system）；桌面端侧边栏分组渲染；移动端汉堡菜单 + 工具 tab 栏；去掉工作台内的 Navbar/Footer |

