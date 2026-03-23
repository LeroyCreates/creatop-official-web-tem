

# Phase 1 实施：Google 登录 + Auth 框架

## 配置确认

- Client ID: `489685225435-b3e2c130j7uvbuqantgpijjtmum8e1o7.apps.googleusercontent.com`
- Redirect URIs: `https://creatopai.lovable.app/auth/callback` + preview URL ✓
- Admin Server: `api-test.s1.creatop.ai`
- 后端接口: `POST /auth/third/login/google/token`（接收 `accessToken`，返回 Creatop JWT）

## 登录流程

```text
Sign in → Google OAuth (implicit flow, response_type=token)
  → 回调 /auth/callback#access_token=xxx
  → 提取 Google access_token
  → 调用 Google userinfo API 获取头像/邮箱
  → POST /auth/third/login/google/token 交换 Creatop JWT
  → 存入 localStorage，刷新页面状态
```

## 文件变更

| 操作 | 文件 | 说明 |
|------|------|------|
| 创建 | `src/config/api.ts` | Admin Server 地址 + `buildBackendUrl` 工具函数 |
| 创建 | `src/services/authStorage.ts` | localStorage 版（参考插件的 chrome.storage 版本，改为纯 localStorage） |
| 创建 | `src/services/googleAuthService.ts` | Web 版 OAuth：`buildAuthUrl` 用 `window.location` 做 redirect_uri，去掉 `chrome.identity`；保留 `fetchGoogleUserInfo` 和 `authenticateWithBackend` |
| 创建 | `src/contexts/AuthContext.tsx` | 参考插件版本，简化掉 billingService（Phase 4 再加） |
| 创建 | `src/pages/AuthCallback.tsx` | 从 URL hash 提取 `access_token` → 调用后端交换 JWT → 存储 → 跳转首页 |
| 创建 | `src/components/LoginModal.tsx` | 简洁弹窗：Google 登录按钮 + 一句话说明 |
| 修改 | `src/App.tsx` | 包裹 `AuthProvider`；添加 `/auth/callback` 路由 |
| 修改 | `src/components/Navbar.tsx` | Sign in 按钮改为触发 `LoginModal`；登录后显示头像 + 下拉菜单（Profile / Logout） |

## 关键实现细节

- **authStorage.ts**：纯 `localStorage.getItem/setItem`，存储 `{ accessToken, refreshToken, userName, userEmail, avatar, expiredAt }`
- **googleAuthService.ts**：`redirect_uri` = `${window.location.origin}/auth/callback`，`response_type=token`，`scope=openid email profile`
- **AuthCallback.tsx**：解析 `window.location.hash`，提取 `access_token`，调 Google userinfo + 后端 `/auth/third/login/google/token`，成功后 `navigate('/')`
- **AuthContext.tsx**：启动时从 localStorage 读取 token，检查过期；暴露 `login/logout/isAuthenticated/user`
- **CORS**：需要你确认 Admin Server 已白名单 `creatopai.lovable.app`，否则后端请求会被浏览器拦截

