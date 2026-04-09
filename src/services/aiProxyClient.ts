import { buildProxyUrl, REQUEST_TIMEOUT_MS } from '@/config/api';

interface ProxyResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface GeminiPart {
  text?: string;
  inline_data?: { mime_type: string; data: string };
}

export interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

export interface GenerateContentRequest {
  contents: GeminiContent[];
  systemInstruction?: { parts: { text: string }[] };
  generationConfig?: Record<string, unknown>;
  safetySettings?: Array<{ category: string; threshold: string }>;
}

export interface GenerateContentResponse {
  candidates?: Array<{
    content: { parts: Array<{ text?: string }>; role: string };
    finishReason?: string;
  }>;
  usageMetadata?: Record<string, number>;
}

interface GeminiProxyPayload {
  model?: string;
  timeoutMs?: number;
  request: GenerateContentRequest;
}

interface TikHubProxyPayload {
  aweme_id?: string;
  share_url?: string;
}

const DEFAULT_TIMEOUT = REQUEST_TIMEOUT_MS || 60000;

const AI_PROXY_CLIENT_ID = 'creatop-extension-prod';
const AI_PROXY_CLIENT_SECRET = 'creatop-shared-secret-20251116-8c2a5c7f1f0b4a3f9d2c4e6b8a0f1c3';

async function hmacSha256(payload: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const payloadData = encoder.encode(payload);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, payloadData);
  const bytes = new Uint8Array(signature);
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function createProxyAuthHeaders(method: string, path: string, body: string): Promise<Record<string, string>> {
  const timestamp = Date.now().toString();
  const upperMethod = method.toUpperCase();
  const canonicalPath = path.startsWith('/') ? path : `/${path}`;
  const payload = `${AI_PROXY_CLIENT_ID}:${timestamp}:${upperMethod}:${canonicalPath}:${body}`;
  const signature = await hmacSha256(payload, AI_PROXY_CLIENT_SECRET);

  return {
    'x-creatop-client': AI_PROXY_CLIENT_ID,
    'x-creatop-ts': timestamp,
    'x-creatop-sign': signature
  };
}

async function postProxy<T>(path: string, payload: unknown, timeoutMs?: number): Promise<T> {
  const url = buildProxyUrl(path);
  const bodyString = JSON.stringify(payload ?? {});

  const authHeaders = await createProxyAuthHeaders('POST', path, bodyString);

  const controller = new AbortController();
  const timeout = timeoutMs ?? DEFAULT_TIMEOUT;
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders
      },
      body: bodyString,
      signal: controller.signal,
    });

    const text = await res.text();
    let parsed: ProxyResponse<T>;

    try {
      parsed = JSON.parse(text) as ProxyResponse<T>;
    } catch {
      throw new Error(`Invalid proxy response: ${text.slice(0, 200)}`);
    }

    if (!parsed.success) {
      throw new Error(parsed.error || `Proxy request failed (HTTP ${res.status})`);
    }

    if (parsed.data === undefined) {
      throw new Error('Proxy response missing data');
    }

    return parsed.data;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Request timed out after ${Math.round(timeout / 1000)}s`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function proxyGeminiGenerate(
  payload: GeminiProxyPayload
): Promise<GenerateContentResponse> {
  return postProxy<GenerateContentResponse>(
    '/api/gemini/generate',
    payload,
    payload.timeoutMs
  );
}

/**
 * Upload a video Blob/File to backend → Google Files API.
 * Backend handles the Google API key and polls until file is ACTIVE.
 * Returns the fileUri usable by proxyGenerateWithFile.
 */
export async function proxyUploadVideoFile(
  file: Blob,
  displayName: string,
  mimeType: string,
  timeoutMs = 300_000
): Promise<{ uri: string; name: string; state: string; mimeType: string }> {
  const path = '/api/gemini/files/upload';
  const url = buildProxyUrl(path);

  // Backend signs multipart requests with body="" (see auth.ts toBodyString)
  const authHeaders = await createProxyAuthHeaders('POST', path, '');

  const form = new FormData();
  form.append('video', file, displayName);
  form.append('displayName', displayName);
  form.append('mimeType', mimeType);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: authHeaders, // do NOT set Content-Type — browser sets boundary
      body: form,
      signal: controller.signal,
    });

    const text = await res.text();
    let parsed: ProxyResponse<{ uri: string; name: string; state: string; mimeType: string }>;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(`Invalid upload response: ${text.slice(0, 200)}`);
    }
    if (!parsed.success || !parsed.data) {
      throw new Error(parsed.error || `Upload failed (HTTP ${res.status})`);
    }
    return parsed.data;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Upload timed out after ${Math.round(timeoutMs / 1000)}s`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ask backend to run Vertex AI generateContent with a previously uploaded
 * Files API fileUri. Used for >20MB videos where inline_data would fail.
 */
export async function proxyGenerateWithFile(payload: {
  fileUri: string;
  mimeType: string;
  prompt: string;
  model?: string;
  generationConfig?: Record<string, unknown>;
  timeoutMs?: number;
}): Promise<GenerateContentResponse> {
  return postProxy<GenerateContentResponse>(
    '/api/gemini/generate-with-file',
    {
      fileUri: payload.fileUri,
      mimeType: payload.mimeType,
      prompt: payload.prompt,
      model: payload.model,
      generationConfig: payload.generationConfig,
    },
    payload.timeoutMs
  );
}

/** TikHub response cache — 5 minute TTL, prevents duplicate API calls for same video */
const tikHubCache = new Map<string, { data: unknown; timestamp: number }>();
const TIKHUB_CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const pendingTikHubRequests = new Map<string, Promise<unknown>>();

export async function proxyTikHubVideo(
  payload: TikHubProxyPayload
): Promise<unknown> {
  const cacheKey = payload.share_url || payload.aweme_id || '';
  if (!cacheKey) return postProxy('/api/tikhub/video', payload);

  // Check cache first
  const cached = tikHubCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < TIKHUB_CACHE_TTL) {
    console.log('[TikHub] Cache hit:', cacheKey.slice(0, 50));
    return cached.data;
  }

  // Deduplicate concurrent requests for the same URL
  const pending = pendingTikHubRequests.get(cacheKey);
  if (pending) {
    console.log('[TikHub] Dedup — reusing pending request:', cacheKey.slice(0, 50));
    return pending;
  }

  const request = postProxy('/api/tikhub/video', payload).then(data => {
    tikHubCache.set(cacheKey, { data, timestamp: Date.now() });
    pendingTikHubRequests.delete(cacheKey);
    return data;
  }).catch(err => {
    pendingTikHubRequests.delete(cacheKey);
    throw err;
  });

  pendingTikHubRequests.set(cacheKey, request);
  return request;
}

/**
 * Refresh an expired TikTok video CDN URL.
 * Clears local cache and re-fetches from TikHub (uses TikHub's 24h server-side cache — no extra charge).
 * Returns the new videoPlayUrl, or empty string on failure.
 */
export async function refreshVideoPlayUrl(shareUrl: string): Promise<string> {
  console.log('[VideoRefresh] URL expired, refreshing for:', shareUrl.slice(0, 60));

  // Clear local 5-min cache so we get a fresh CDN URL from TikHub
  tikHubCache.delete(shareUrl);

  try {
    const tikHubResponse = (await proxyTikHubVideo({ share_url: shareUrl })) as any;
    // Support both: direct aweme_detail or nested under .data
    const videoMeta = tikHubResponse?.data || tikHubResponse;
    const newUrl = videoMeta?.aweme_detail?.video?.play_addr?.url_list?.[0] || '';

    if (newUrl) {
      console.log('[VideoRefresh] New URL obtained:', newUrl.slice(0, 80) + '...');
    } else {
      console.warn('[VideoRefresh] TikHub returned no play URL');
    }

    return newUrl;
  } catch (err) {
    console.error('[VideoRefresh] Failed to refresh URL:', err);
    return '';
  }
}

/**
 * Enhanced TikTok video data — extracts additional fields from TikHub response
 * (creator info, music, hashtags, extended stats)
 */
export interface EnhancedVideoData {
  title?: string;
  videoPlayUrl?: string;
  thumbnailUrl?: string;
  duration?: number;
  author?: { uniqueId?: string; nickname?: string; avatar?: string; followerCount?: number };
  music?: { title?: string; author?: string; duration?: number };
  hashtags?: string[];
  stats?: { views: number; likes: number; comments: number; shares: number; saves?: number };
}

export async function fetchEnhancedVideoData(shareUrl: string): Promise<EnhancedVideoData> {
  const raw = (await proxyTikHubVideo({ share_url: shareUrl })) as any;
  const meta = raw?.data || raw;
  const detail = meta?.aweme_detail;

  if (!detail) return {};

  return {
    title: detail.desc || '',
    videoPlayUrl: detail.video?.play_addr?.url_list?.[0] || '',
    thumbnailUrl: detail.video?.origin_cover?.url_list?.[0] || detail.video?.cover?.url_list?.[0] || '',
    duration: Math.round((detail.video?.duration || 0) / 1000),
    author: {
      uniqueId: detail.author?.unique_id,
      nickname: detail.author?.nickname,
      avatar: detail.author?.avatar_medium?.url_list?.[0],
      followerCount: detail.author?.follower_count,
    },
    music: {
      title: detail.music?.title,
      author: detail.music?.author,
      duration: Math.round((detail.music?.duration || 0)),
    },
    hashtags: (detail.text_extra || [])
      .filter((t: any) => t.hashtag_name)
      .map((t: any) => `#${t.hashtag_name}`),
    stats: {
      views: detail.statistics?.play_count || 0,
      likes: detail.statistics?.digg_count || 0,
      comments: detail.statistics?.comment_count || 0,
      shares: detail.statistics?.share_count || 0,
      saves: detail.statistics?.collect_count || 0,
    },
  };
}

export function extractGeminiText(response: GenerateContentResponse): string {
  return response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
}

export function cleanJsonResponse(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?\s*```\s*$/, '');
  }
  cleaned = cleaned.trim();

  // Attempt to repair truncated JSON (e.g. when AI output is cut off by maxOutputTokens)
  try {
    JSON.parse(cleaned);
    return cleaned;
  } catch {
    // Try to close unclosed brackets/braces
    return repairTruncatedJson(cleaned);
  }
}

/**
 * Best-effort repair for JSON truncated mid-stream.
 * Trims the trailing incomplete value, then closes all open brackets/braces.
 */
function repairTruncatedJson(text: string): string {
  // Remove trailing incomplete string value (e.g. `"key": "some text that was cut`)
  let repaired = text.replace(/,\s*"[^"]*"?\s*:\s*"[^"]*$/, '');
  // Remove trailing incomplete key (e.g. `"key`)
  repaired = repaired.replace(/,\s*"[^"]*$/, '');
  // Remove dangling comma
  repaired = repaired.replace(/,\s*$/, '');

  // Count unclosed brackets and braces
  let openBraces = 0;
  let openBrackets = 0;
  let inString = false;
  let escape = false;

  for (const ch of repaired) {
    if (escape) { escape = false; continue; }
    if (ch === '\\' && inString) { escape = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === '{') openBraces++;
    else if (ch === '}') openBraces--;
    else if (ch === '[') openBrackets++;
    else if (ch === ']') openBrackets--;
  }

  // Close open arrays then objects
  for (let i = 0; i < openBrackets; i++) repaired += ']';
  for (let i = 0; i < openBraces; i++) repaired += '}';

  return repaired;
}
