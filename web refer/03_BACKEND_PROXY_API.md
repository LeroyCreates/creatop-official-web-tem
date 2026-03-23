# Proxy Server API 文档（RazeStar-API Key Service）

**仓库**：`Leooooooow/Test-Ali-API-Server`
**描述**：集中代理 Creatop Chrome 扩展的 Gemini（Vertex AI）与 TikHub 请求，屏蔽真实凭证并通过 HMAC 头进行鉴权。
**技术栈**：Node.js + Express + TypeScript
**默认端口**：`4010`

---

## 认证方式

所有请求（除 `/health`）需携带 HMAC-SHA256 签名头：

| Header | 说明 |
|--------|------|
| `x-creatop-client` | 客户端标识符 |
| `x-creatop-ts` | 请求时间戳（Unix 毫秒，服务端允许 ±5 分钟漂移） |
| `x-creatop-sign` | HMAC-SHA256 签名（使用 `PROXY_SHARED_SECRET`） |

签名生成逻辑见前端 `src/utils/aiProxyAuth.ts`（已在 `frontend-reference/aiProxyClient.ts` 中封装）。

**multipart/form-data 请求**：签名时 body 使用空字符串计算。

---

## 端点列表

### GET /health
健康检查，无需认证。

**响应**：`200 OK`

---

### POST /api/gemini/generate

**功能**：转发前端构造的 Gemini `generateContent` 请求到 Vertex AI，支持文件上传（file_buffer）。

**请求体**（JSON）：
```json
{
  "model": "gemini-2.5-flash",        // 可选，覆盖默认模型
  "timeoutMs": 60000,                 // 可选，超时毫秒
  "request": {
    "contents": [
      {
        "role": "user",
        "parts": [
          { "text": "你的问题" },
          {
            "file_buffer": {           // 可选：上传文件
              "data": "<base64>",
              "mimeType": "video/mp4"
            }
          }
        ]
      }
    ],
    "systemInstruction": {            // 可选
      "parts": [{ "text": "系统提示" }]
    },
    "generationConfig": {             // 可选
      "temperature": 0.7,
      "maxOutputTokens": 8192
    }
  }
}
```

**服务端处理逻辑**：
1. 检测 request 中是否有 `file_buffer` 字段
2. 如有，先上传到 Gemini Files API，获取 `file_uri`
3. 用 `file_uri` 替换 `file_buffer`
4. 转发到 Vertex AI `generateContent` 接口

**响应体**（JSON）：
```json
{
  "success": true,
  "data": {
    "candidates": [
      {
        "content": {
          "parts": [{ "text": "AI 回复内容" }],
          "role": "model"
        },
        "finishReason": "STOP"
      }
    ],
    "usageMetadata": { ... }
  }
}
```

**提取文本**：
```ts
const text = result.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
```

---

### POST /api/tikhub/video

**功能**：通过服务器端持有的 TikHub API Key 获取 TikTok 视频元数据。

**请求体**（JSON）：
```json
{
  "share_url": "https://www.tiktok.com/@user/video/1234567890"
}
```

或：
```json
{
  "aweme_id": "1234567890"
}
```

**响应体**（JSON）：
```json
{
  "success": true,
  "data": {
    // TikHub 返回的原始视频数据结构
    "aweme_id": "...",
    "author": { ... },
    "video": { "play_addr": { "url_list": [...] }, ... },
    "statistics": { "play_count": 0, "digg_count": 0, ... },
    ...
  }
}
```

---

## 环境变量

| 变量 | 必填 | 说明 |
|------|------|------|
| `PORT` | 否 | HTTP 监听端口，默认 `4010` |
| `ALLOWED_ORIGINS` | 否 | 逗号分隔的允许跨域来源 |
| `PROXY_SHARED_SECRET` | 是 | 与前端共享的 HMAC 密钥（最少 16 字符） |
| `GEMINI_PROJECT_ID` | 是 | GCP 项目 ID |
| `GEMINI_LOCATION` | 是 | Vertex AI 区域，如 `us-central1` |
| `GEMINI_MODEL` | 否 | 默认模型，如 `gemini-2.5-flash` |
| `GEMINI_CLIENT_EMAIL` | 是 | GCP 服务账号邮箱 |
| `GEMINI_PRIVATE_KEY` | 是 | GCP 服务账号私钥 |
| `GEMINI_API_KEY` | 是 | Gemini Files API 密钥（aistudio.google.com） |
| `TIKHUB_API_URL` | 否 | TikHub 上游接口地址，默认 `https://api.tikhub.io` |
| `TIKHUB_API_KEY` | 是 | TikHub API Key |
| `TIKHUB_TIMEOUT_MS` | 否 | TikHub 请求超时，默认 `15000` |
| `GEMINI_TIMEOUT_MS` | 否 | Gemini 请求超时，默认 `60000` |

---

## 前端调用方式

前端通过 `src/services/aiProxyClient.ts`（参见 `frontend-reference/aiProxyClient.ts`）调用：

```ts
import { proxyGeminiGenerate, proxyTikHubVideo } from '@/services/aiProxyClient';

// Gemini 请求
const result = await proxyGeminiGenerate({
  request: {
    contents: [{ role: 'user', parts: [{ text: 'prompt' }] }]
  }
});

// TikHub 请求
const videoData = await proxyTikHubVideo({ share_url: 'https://...' });
```

认证头由 `src/utils/aiProxyAuth.ts` 自动生成，无需手动处理。
