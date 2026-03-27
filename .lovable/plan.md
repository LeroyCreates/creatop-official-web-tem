

# 优化方案：去除 Dark Mode + 加入多语言切换 + 修复构建错误

## 一、修复构建错误（前置）

**文件**：`src/components/results/SceneCard.tsx`
- `SceneCardProps` 是联合类型 `AnalysisSceneProps | ScriptSceneProps`，JSX 无法对联合类型做判别
- 将 `videoUrl`、`startTime`、`endTime`、`sceneIndex` 作为可选属性加到 `ScriptSceneProps` 中，消除 TS2322 错误

## 二、去除全局 Dark Mode，换成多语言切换

**文件**：`src/components/Navbar.tsx`

### 未登录状态（桌面端）
- 删除独立的日/夜模式圆形按钮（第 216-222 行）
- 替换为 `<LanguageSwitcher />` 组件（已有 `src/components/LanguageSwitcher.tsx`）
- 保留 "Get started" 按钮

### 已登录状态（桌面端头像下拉菜单）
- 删除 Dark/Light mode 菜单项（第 202-205 行）
- 不再需要 `useTheme`、`Moon`、`Sun` 的 import

### 移动端侧边栏
- 删除所有 Dark/Light mode 按钮（登录和未登录两处，第 316-319 行、第 326-329 行）
- 在移动端底部加一个 `<LanguageSwitcher />` 替代

### 清理
- 移除 `import { useTheme } from "next-themes"`
- 移除 `Moon`, `Sun` 图标 import
- 移除 `toggleTheme` 函数

## 三、Settings 页面优化

**文件**：`src/pages/SettingsPage.tsx`

当前设置页已经很完整（参考截图），主要做几个视觉提升：

1. **移动端顶部 Tab 导航**：在 `md:hidden` 下显示一行水平滚动的 tab 按钮（Account / Billing / Preferences / Support），方便手机用户快速跳转，不用长滚动
2. **Preferences 区块去掉多余空白**：当前 Language 下拉和 Credit Alerts 之间的间距可以更紧凑
3. **Support 区块加圆角卡片图标**：给 Help Center、Send Feedback、Privacy Policy 每项加上统一的左侧小图标容器，和上方的 Plan 卡片风格一致

## 实施范围

| 文件 | 改动 |
|------|------|
| `src/components/results/SceneCard.tsx` | `ScriptSceneProps` 加 4 个可选属性，修复构建错误 |
| `src/components/Navbar.tsx` | 删除所有 Dark Mode 相关代码；桌面端未登录和移动端加 `<LanguageSwitcher />` |
| `src/pages/SettingsPage.tsx` | 加移动端水平 tab 导航 |

