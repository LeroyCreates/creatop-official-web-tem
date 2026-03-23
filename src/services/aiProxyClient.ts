/**
 * AI Proxy Client — Web version
 * Uses Bearer token (BladeX JWT) instead of HMAC signing
 */
import { buildProxyUrl, REQUEST_TIMEOUT_MS } from '@/config/api';
import { getStoredAuth } from '@/services/authStorage';

interface ProxyResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Gemini types (subset)
export interface GeminiPart {
  text?: string;
  inline_data?: { mime_type: string; data: string };
  file_buffer?: { data: string; mimeType: string };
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

const DEFAULT_TIMEOUT = REQUEST_TIMEOUT_MS;

async function postProxy<T>(path: string, payload: unknown, timeoutMs?: number): Promise<T> {
  const auth = getStoredAuth();
  if (!auth?.accessToken) {
    throw new Error('Not authenticated. Please log in first.');
  }

  const url = buildProxyUrl(path);
  const controller = new AbortController();
  const timeout = timeoutMs ?? DEFAULT_TIMEOUT;
  const timer = globalThis.setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${auth.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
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

export async function proxyTikHubVideo(
  payload: TikHubProxyPayload
): Promise<unknown> {
  return postProxy('/api/tikhub/video', payload);
}

/**
 * Convenience: extract text from Gemini response
 */
export function extractGeminiText(response: GenerateContentResponse): string {
  return response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
}

/**
 * Clean JSON from Gemini response (remove ```json wrappers)
 */
export function cleanJsonResponse(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?\s*```\s*$/, '');
  }
  return cleaned.trim();
}
