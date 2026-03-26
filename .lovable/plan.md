

# 导航栏 & 登录流程优化方案

## 当前问题

1. **两个按钮竞争注意力**：「Sign in」和「Get started」并排，用户不知道该点哪个
2. **Get started 没触发登录**：它直接跳转 `/tools`，而 Sign in 才弹登录框——逻辑割裂
3. **登录弹窗文案过度设计**：渐变头部 + "Unlock all AI-powered creator tools" 太重
4. **Credits 徽章占据导航栏空间**：登录后 credits + 头像 + 名字让顶栏很拥挤
5. **主题切换按钮位置突兀**：圆形边框按钮和其他元素风格不统一

---

## 建议清单（按优先级）

### 建议 1：只保留一个「Get started」按钮
- 删除「Sign in」按钮
- 「Get started」的逻辑改为：未登录 → 弹出登录框；已登录 → 跳转 `/tools`
- 移动端同理，只保留一个按钮

### 建议 2：简化登录弹窗
- 去掉渐变头部和浮动 logo 装饰
- 只保留：标题「Sign in to continue」+ Google 按钮
- 更小更轻量，像 Genspark 那样的极简风格

### 建议 3：Credits 移入头像下拉菜单
- 导航栏不再单独显示 credits 徽章
- 在头像下拉菜单顶部显示「🪙 XX Credits」
- 顶栏更干净

### 建议 4：登录后「Get started」变为头像按钮
- 已登录时，右侧只显示头像（去掉用户名文字，只保留头像圆形按钮）
- 点击展开下拉：Credits / Library / Settings / Log out
- 参考 Manus 的极简头像按钮风格

### 建议 5：主题切换移入头像下拉菜单或页脚
- 顶栏去掉独立的日/夜模式按钮
- 放到头像下拉菜单底部（登录后）或页脚（未登录时）
- 减少顶栏元素数量

---

## 实施范围

| 文件 | 改动 |
|------|------|
| `src/components/Navbar.tsx` | 删除 Sign in 按钮；Get started 改为条件逻辑（未登录弹框/已登录跳转）；删除 credits 徽章；精简头像按钮（去用户名）；主题切换移入下拉菜单；移动端同步简化 |
| `src/components/LoginModal.tsx` | 去掉渐变头部装饰；简化为标题 + Google 按钮的极简卡片 |

