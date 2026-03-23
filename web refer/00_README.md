# Creatop Web 应用迁移 — 参考资料包

## 任务目标

将现有 TikTok 分析 **Chrome 插件**的全部功能迁移为独立 **Web 网页**，共享所有组件/服务代码，仅替换 Chrome 专属 API。

环境变量开关：`VITE_IS_WEBAPP=true`（在 `vite.webapp.config.ts` 中已硬编码）

---

## 后端服务

| 服务 | 仓库 | 用途 | 认证方式 |
|------|------|------|---------|
| Admin Server | `Leooooooow/Creatop-Extension-Admin-Server` | 用户/积分/支付/资源库 CRUD | `Blade-Auth: Bearer <JWT>` |
| Proxy Server | `Leooooooow/Test-Ali-API-Server` | Gemini AI 代理 + TikHub 视频数据 | HMAC-SHA256 三头签名 |

**Admin Server 测试地址**：`http://api-test.s1.creatop.ai`

**Proxy Server 核心端点**：
- `POST /api/gemini/generate` — AI 分析 / 脚本生成 / 深度对话
- `POST /api/tikhub/video` — TikTok 视频元数据

**Proxy Server 认证头**（见 `src/services/aiProxyClient.ts`）：
```
x-creatop-client: <client_id>
x-creatop-ts: <timestamp>
x-creatop-sign: <HMAC-SHA256 signature>
```

---

## 文件夹说明

```
web refer/
├── 00_README.md              ← 本文件
├── 01_MIGRATION_PLAN.md      ← 8步迁移计划（详细代码级说明）
├── 02_BACKEND_ADMIN_API.md   ← Admin Server 完整 API 文档
├── 03_BACKEND_PROXY_API.md   ← Proxy Server API + 认证说明
│
├── frontend-modify/          ← 【直接修改这些文件】
│   ├── package.json          → 根目录 package.json（加 3 条 webapp:* 脚本）
│   ├── authStorage.ts        → src/services/authStorage.ts
│   ├── analyticsService.ts   → src/services/analyticsService.ts
│   ├── googleAuthService.ts  → src/services/googleAuthService.ts
│   ├── chatService.ts        → src/services/chatService.ts
│   ├── AnalysisView.tsx      → src/components/AnalysisView.tsx
│   └── ScriptView.tsx        → src/components/ScriptView.tsx
│
├── frontend-new/             ← 【新建这些文件（放到项目根目录或指定位置）】
│   ├── vite.webapp.config.ts → 项目根目录/vite.webapp.config.ts
│   ├── index.webapp.html     → 项目根目录/index.webapp.html
│   └── webapp_main.tsx       → src/webapp/main.tsx
│
└── frontend-reference/       ← 【只读参考，理解依赖关系用】
    ├── vite.config.ts        ← 原插件 Vite 配置（新配置的模板）
    ├── index.html            ← 原 HTML 入口
    ├── main.tsx              ← 原 React 入口
    ├── storage_adapter.ts    ← src/adapters/storage.ts（chromeStorageAdapter）
    ├── aiProxyClient.ts      ← src/services/aiProxyClient.ts（proxyGeminiGenerate）
    ├── resLibraryService.ts  ← src/services/resLibraryService.ts（资源库调用签名）
    ├── App.tsx               ← src/sidepanel/App.tsx（主应用组件）
    ├── AuthContext.tsx       ← src/contexts/AuthContext.tsx
    ├── IntlContext.tsx       ← src/contexts/IntlContext.tsx
    └── background.ts         ← src/background/background.ts（含 DEEP_CHAT prompt 逻辑）
```

---

## 执行顺序

按照 `01_MIGRATION_PLAN.md` 中的 Step 1 → Step 8 顺序执行：

1. **新建3个文件**（Step 1）+ **package.json 加脚本**（Step 2）
2. **修复 authStorage.ts**（Step 3）— 关键阻断项，优先处理
3. **修复 analyticsService.ts**（Step 4）— 崩溃阻断项
4. **修改 googleAuthService.ts**（Step 5）— Web OAuth 流程
5. **修改 AnalysisView.tsx**（Step 6）— isWebApp 分支
6. **修改 ScriptView.tsx**（Step 7）— isWebApp 分支
7. **修改 chatService.ts**（Step 8）— 替换模拟数据

---

## 验证步骤

```bash
# 1. Web 版构建（必须零错误）
npm run webapp:build

# 2. 原插件构建（确保不受影响）
npm run build

# 3. 本地开发预览
npm run webapp:dev
# 浏览器打开 http://localhost:8081

# 4. 功能验证清单
# ☑ 登录流程（Google OAuth）
# ☑ 粘贴 TikTok 链接 → 分析
# ☑ 脚本生成
# ☑ 资源库
# ☑ 设置 / 账单页面
# ☑ 深度对话
# ☑ 10 种语言切换
```

---

## 关键技术说明

### isWebApp 判断方式
```tsx
const isWebApp = import.meta.env.VITE_IS_WEBAPP === 'true';
```

### chromeStorageAdapter（localStorage 回退）
已在 `frontend-reference/storage_adapter.ts` 中。Web 版会自动走 localStorage 分支，无需修改。

### proxyGeminiGenerate 调用签名
```ts
import { proxyGeminiGenerate } from '@/services/aiProxyClient';
const result = await proxyGeminiGenerate({ request: GenerateContentRequest });
// result 是 GenerateContentResponse
// 提取文本：result.candidates?.[0]?.content?.parts?.[0]?.text
```

### resLibraryService 调用签名
```ts
import resLibraryService from '@/services/resLibraryService';
// 保存视频到素材库
const videoId = await resLibraryService.saveVideoToLibrary(videoData);
// 创建分析记录
const { videoId, analysisId } = await resLibraryService.createAnalysisReport(analysisData);
```
