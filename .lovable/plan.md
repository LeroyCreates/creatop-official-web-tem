

# Settings 入口 — 用户头像下拉菜单

## 改动

### 桌面端（`Navbar.tsx`）
在用户头像 `DropdownMenuContent` 中，`Log out` 上方新增一个 `Settings` 菜单项，点击跳转 `/settings`。图标用 `Settings` (lucide)。

### 移动端（`Navbar.tsx`）
在侧边栏用户信息区域（头像+姓名下方），`Log out` 按钮上方，新增一个 `Settings` 按钮，点击跳转 `/settings` 并关闭侧边栏。

### 路由（`App.tsx`）
添加 `/settings` 路由，lazy load `SettingsPage`。

### 新页面（`src/pages/SettingsPage.tsx`）
参考之前 Plan 中的 6 个卡片模块：Personal Info、Plan Info、Credits Status、Language、Notification、About。未登录时显示提示并引导登录。

## 文件变更

| 操作 | 文件 | 说明 |
|------|------|------|
| 修改 | `src/components/Navbar.tsx` | 桌面端下拉菜单和移动端侧边栏增加 Settings 入口 |
| 修改 | `src/App.tsx` | 添加 `/settings` 路由 |
| 创建 | `src/pages/SettingsPage.tsx` | 设置页面，6 个模块卡片布局 |

