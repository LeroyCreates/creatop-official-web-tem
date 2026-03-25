

# 首页资源区精简 + 整合到 Resources 导航

## 问题
首页两个大区块（"Start with what you need" 4卡片 + "Popular resources" 6卡片）占据过多篇幅，且内容与 Resources 页面重复。

## 方案

### 1. 首页精简：合并为一个紧凑横条
删除两个大区块（第 158-227 行），替换为一个轻量的单行导航条：

```
Templates · Guides · Compare · Examples → Browse all resources
```

用一行 pill 按钮 + 简短标语，占 ~100px 高度而非现在的 ~600px。类似：

```text
┌─────────────────────────────────────────────────────┐
│  📚 Start with what you need                        │
│  [Templates] [Guides] [Compare] [Examples]  → All   │
└─────────────────────────────────────────────────────┘
```

### 2. Navbar Resources 下拉增加 Blog 入口
当前 Navbar 的 Resources 下拉已有 Blog、Guides、Templates 链接。确认 Compare 和 Examples 也在其中（如果没有则补上），让用户随时可从导航进入。

## 文件变更

| 文件 | 改动 |
|------|------|
| `src/pages/Index.tsx` | 删除 "Resource entrypoints" 和 "Popular resources" 两个 section，替换为一个紧凑的资源导航条 |
| `src/components/Navbar.tsx` | 确认 Resources 下拉包含 Blog、Guides、Templates、Compare、Examples 五个入口 |

