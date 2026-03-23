import { buildAiProxyUrl, REQUEST_TIMEOUT_MS } from '@/config/api';
import { createProxyAuthHeaders } from '@/utils/aiProxyAuth';
import type { GenerateContentRequest, GenerateContentResponse } from '@/types/gemini';

interface ProxyResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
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

const DEFAULT_PROXY_TIMEOUT_MS = 60_000;

async function postProxyRequest<T>(path: string, payload: unknown, timeoutOverride?: number): Promise<T> {
  const url = buildAiProxyUrl(path);
  const bodyString = JSON.stringify(payload ?? {});
  const headers = await createProxyAuthHeaders({
    method: 'POST',
    path,
    body: bodyString
  });

  headers['Content-Type'] = 'application/json';

  const controller = new AbortController();
  const timeoutMs = timeoutOverride ?? REQUEST_TIMEOUT_MS ?? DEFAULT_PROXY_TIMEOUT_MS;
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: bodyString,
      signal: controller.signal
    });

    let parsed: ProxyResponse<T>;
    const text = await response.text();
    try {
      parsed = JSON.parse(text) as ProxyResponse<T>;
    } catch (error) {
      throw new Error(`Invalid proxy response: ${text || (error as Error).message}`);
    }

    if (!parsed.success) {
      throw new Error(parsed.error || 'Proxy request failed');
    }

    if (typeof parsed.data === 'undefined') {
      throw new Error('Proxy response missing data');
    }

    return parsed.data;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function proxyGeminiGenerate(payload: GeminiProxyPayload): Promise<GenerateContentResponse> {
  return postProxyRequest<GenerateContentResponse>('/api/gemini/generate', payload, payload.timeoutMs);
}

export async function proxyTikHubVideo(payload: TikHubProxyPayload): Promise<unknown> {
  return postProxyRequest('/api/tikhub/video', payload);
}
