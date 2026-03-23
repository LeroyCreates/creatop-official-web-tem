# 迁移方案：Chrome 插件 → 独立 Web 应用（实施计划）

## Context
将现有 TikTok 分析 Chrome 插件的全部功能部署为独立 Web 网页，共享所有组件/服务代码，仅替换 Chrome 专属 API。通过环境变量 `VITE_IS_WEBAPP=true` 作为运行时分支判断开关。

已确认关键事实：
- `paymentService.ts` 已有 `typeof chrome !== 'undefined' && chrome.tabs` 双路守卫，**无需修改**
- `LibraryView.tsx` 的 `chrome.storage.onChanged` 已有 `typeof chrome === 'undefined'` 守卫，**无需修改**
- `useAutoFetchCurrentVideo.ts` 已有 `hasChromeStorage()` 守卫，webapp 中自动跳过
- `chatService.ts` 已有 `else` 分支，但目前是模拟数据，需替换为真实调用

---

## Step 1: 新建3个文件

### `vite.webapp.config.ts`（放项目根目录）
参见 `frontend-new/vite.webapp.config.ts`，直接复制到项目根目录。

关键点：去掉 `crx()` 和 `componentTagger()`，改 `outDir: 'dist-webapp'`，注入：
```ts
'import.meta.env.VITE_IS_WEBAPP': JSON.stringify('true'),
```

### `index.webapp.html`（放项目根目录）
参见 `frontend-new/index.webapp.html`，直接复制到项目根目录。

### `src/webapp/main.tsx`（新建目录+文件）
参见 `frontend-new/webapp_main.tsx`，放到 `src/webapp/main.tsx`：
```tsx
import { createRoot } from 'react-dom/client';
import App from '../sidepanel/App';
import '../index.css';
import { IntlContextProvider } from '../contexts/IntlContext';
import { AuthProvider } from '@/contexts/AuthContext';

createRoot(document.getElementById('root')!).render(
  <IntlContextProvider><AuthProvider><App /></AuthProvider></IntlContextProvider>
);
```

---

## Step 2: `package.json` 新增3条脚本
参见 `frontend-modify/package.json`（已包含），在 `scripts` 中添加：
```json
"webapp:dev": "vite --config vite.webapp.config.ts",
"webapp:build": "vite build --config vite.webapp.config.ts",
"webapp:preview": "vite preview --config vite.webapp.config.ts"
```

---

## Step 3: 修复 `src/services/authStorage.ts`（关键阻断项）

**问题**：`getChromeStorage()` 返回 null 时，save/get/clear 三个函数直接 return，认证信息无法持久化，Web 版登录后刷新页面即丢失 token。

**修改方式**：在 null 分支中改为使用 `chromeStorageAdapter`（已有 localStorage 回退）进行 JSON 序列化存储。

在文件顶部添加 import：
```ts
import { chromeStorageAdapter } from '@/adapters/storage';
```

`saveAuth` 函数的 null 分支改为：
```ts
if (!storage) {
  const data = { ...payload, expiredAt: normalizeExpire(payload.expiredAt), updatedAt: Date.now() };
  await chromeStorageAdapter.setItem(STORAGE_KEY, JSON.stringify(data));
  return;
}
```

`getStoredAuth` 函数的 null 分支改为：
```ts
if (!storage) {
  const raw = await chromeStorageAdapter.getItem(STORAGE_KEY);
  if (!raw) return null;
  const auth = JSON.parse(raw) as StoredAuthPayload;
  const expiredAt = normalizeExpire(auth.expiredAt);
  if (expiredAt && Date.now() > expiredAt) {
    await clearStoredAuth();
    return null;
  }
  return auth;
}
```

`clearStoredAuth` 函数的 null 分支改为：
```ts
if (!storage) {
  await chromeStorageAdapter.removeItem(STORAGE_KEY);
  return;
}
```

---

## Step 4: 修复 `src/services/analyticsService.ts`

**问题**：全文直接裸调 `chrome.storage.local.get/set`，无任何守卫，Web 版会崩溃。

**修改方式**：在文件顶部添加 import：
```ts
import { chromeStorageAdapter } from '@/adapters/storage';
```

将所有 `chrome.storage.local` 调用替换为 `chromeStorageAdapter`，对象值先 JSON 序列化。

关键位置（共约8处）：

| 方法 | 原调用 | 替换为 |
|------|--------|--------|
| `getOrCreateClientId` | `chrome.storage.local.get('ga_client_id')` | `await chromeStorageAdapter.getItem('ga_client_id')` |
| `getOrCreateClientId` | `chrome.storage.local.set({ ga_client_id })` | `await chromeStorageAdapter.setItem('ga_client_id', clientId)` |
| `getOrCreateSessionId` | `chrome.storage.local.get(['ga_session_id','ga_session_timestamp'])` | 分两次 `getItem` |
| `getOrCreateSessionId` | `chrome.storage.local.set({ga_session_id, ga_session_timestamp})` | 两次 `setItem` |
| `setUserProperties` | `chrome.storage.local.set({ ga_user_properties })` | `setItem('ga_user_properties', JSON.stringify(properties))` |
| `getUserProperties` | `chrome.storage.local.get('ga_user_properties')` | `getItem` + `JSON.parse` |
| `setEnabled` | `chrome.storage.local.set({ ga_enabled })` | `setItem('ga_enabled', String(enabled))` |
| `isAnalyticsEnabled` | `chrome.storage.local.get('ga_enabled')` | `getItem` + 判断 |
| `setDebugMode` | `chrome.storage.local.set({ ga_debug_mode })` | `setItem('ga_debug_mode', String(debug))` |
| `isDebugMode` | `chrome.storage.local.get('ga_debug_mode')` | `getItem` + 判断 |

---

## Step 5: 修改 `src/services/googleAuthService.ts`（Web OAuth）

**问题**：`loginWithGoogle()` 依赖 `chrome.identity.launchWebAuthFlow`，Web 版不可用。

**修改方式**：在类中新增两个 static 方法：

```ts
// Web 版 Google 登录（标准 OAuth 重定向）
static loginWithGoogleWeb(): void {
  const redirectUri = `${window.location.origin}/auth/callback`;
  const authUrl = this.buildAuthUrl(redirectUri);
  window.location.href = authUrl;
}

// 处理 OAuth 回调（在 /auth/callback 页面调用）
static async handleWebCallback(accessToken: string): Promise<GoogleAuthResult> {
  try {
    const googleUserInfo = await this.fetchGoogleUserInfo(accessToken);
    const backendUserInfo = await this.authenticateWithBackend(accessToken);
    const backendAccessToken = (backendUserInfo as any)?.accessToken ?? (backendUserInfo as any)?.token;
    if (!backendAccessToken) throw new Error('Backend auth failed: no accessToken');
    return {
      accessToken: backendAccessToken,
      userInfo: { ...googleUserInfo, ...backendUserInfo, accessToken: backendAccessToken },
    };
  } catch (error) {
    return { accessToken: '', error: error instanceof Error ? error.message : 'Auth failed' };
  }
}
```

**注意**：`buildAuthUrl` 的 `response_type` 需改为 `"code"` 以支持标准重定向流（而非 implicit flow）。根据后端实际支持的流程调整。

---

## Step 6: 修改 `src/components/AnalysisView.tsx`

在文件顶部添加：
```tsx
const isWebApp = import.meta.env.VITE_IS_WEBAPP === 'true';
```

新增 import：
```ts
import { proxyGeminiGenerate } from '@/services/aiProxyClient';
```

| 调用位置 | 原实现 | Webapp 替换 |
|---------|--------|------------|
| `mode: 'current'` Tab 显示 | 始终显示 | `isWebApp` 时隐藏，默认 mode 改为 `'link'` |
| `GET_CURRENT_VIDEO`（~line 110） | `chrome.runtime.sendMessage` | `isWebApp` 分支不可达（tab 已隐藏） |
| `ANALYZE_VIDEO`（~line 4548） | `chrome.runtime.sendMessage` | `isWebApp` 时直接 `proxyGeminiGenerate(analysisRequest.request)` |
| `DOWNLOAD_VIDEO`（~line 3000） | `chrome.runtime.sendMessage` | `isWebApp` 时 `fetch(videoUrl)` → Blob → `<a download>` |
| `COLLECT_TO_LIBRARY`（4处） | `chrome.runtime.sendMessage` | `isWebApp` 时直接调用 `resLibraryService.saveVideoToLibrary(...)` 和 `resLibraryService.createAnalysisReport(...)` |

---

## Step 7: 修改 `src/components/ScriptView.tsx`

在文件顶部添加：
```tsx
const isWebApp = import.meta.env.VITE_IS_WEBAPP === 'true';
```

新增 import：
```ts
import { proxyGeminiGenerate } from '@/services/aiProxyClient';
```

| 调用位置 | 原实现 | Webapp 替换 |
|---------|--------|------------|
| `mode: 'current'` 默认值（line 304） | 默认 `'current'` | `isWebApp` 时默认 `'link'` |
| `GET_CURRENT_VIDEO`（~line 1376） | `chrome.runtime.sendMessage` | `isWebApp` 时直接调用 `tiktokVideoService.getCurrentVideo()` |
| `GENERATE_SCRIPT_ENHANCED`（~line 2092） | `chrome.runtime.sendMessage` | `isWebApp` 时直接 `proxyGeminiGenerate(scriptRequestForBackground.request)` |
| `COLLECT_TO_LIBRARY`（3处） | `chrome.runtime.sendMessage` | `isWebApp` 时直接调用 `resLibraryService` |

---

## Step 8: 修改 `src/services/chatService.ts`

**问题**：`sendChatMessage` 的 `else` 分支是 setTimeout 2s 模拟数据，Web 版需要真实调用。

新增 import：
```ts
import { proxyGeminiGenerate } from '@/services/aiProxyClient';
```

将 else 分支替换为（参考 `frontend-reference/background.ts` 中 `DEEP_CHAT` 消息处理逻辑来构建 prompt）：
```ts
} else {
  // Web 版直接调用 Gemini 代理
  try {
    // 参考 background.ts 中 DEEP_CHAT 的 prompt 构建方式
    const systemPrompt = `你是一个专业的TikTok内容分析助手...`; // 从 background.ts 提取
    const userPrompt = buildDeepChatPrompt(contextData); // 参考 background.ts 实现
    const result = await proxyGeminiGenerate({
      request: {
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
      }
    });
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    resolve({ success: true, data: { response: text } });
  } catch (err) {
    reject(err);
  }
}
```

**注意**：需阅读 `frontend-reference/background.ts` 中搜索 `DEEP_CHAT` 关键字，找到完整的 prompt 构建逻辑后完整提取。

---

## 无需修改（已自带守卫）

- `src/services/paymentService.ts` — 已有 `typeof chrome !== 'undefined' && chrome.tabs` 双路守卫 ✓
- `src/components/LibraryView.tsx` — `chrome.storage.onChanged` 已有 `typeof chrome === 'undefined'` 守卫 ✓
- `src/hooks/useAutoFetchCurrentVideo.ts` — 已有 `hasChromeStorage()` 守卫，webapp 直接跳过 ✓
- `src/locales/`、`src/contexts/`、`src/hooks/`、`src/adapters/storage.ts`、`src/components/ui/` 等 ✓

---

## 验证步骤

1. `npm run webapp:build` — 零错误
2. `npm run build` — 原插件构建不受影响
3. `npm run webapp:dev` → 浏览器打开 → 验证登录流程
4. 粘贴 TikTok 链接 → 分析 → 查看结果
5. 脚本生成、资源库、设置、账单页面逐一验证
6. 深度对话功能验证
7. 10 种语言切换验证
