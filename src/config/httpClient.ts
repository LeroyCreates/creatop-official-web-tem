import { buildBackendUrl } from './api';
import { getStoredAuth, clearStoredAuth, shouldRefreshSession, ensureSessionFresh } from '@/services/authStorage';

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  /** Skip session auto-refresh (used internally by refresh itself) */
  skipSessionRefresh?: boolean;
}

/** Module-level flag to avoid recursive refresh inside refresh calls */
let isRefreshingSession = false;

export async function fetchBackend<T>(path: string, options: RequestOptions = {}): Promise<T> {
  // Auto-refresh session if near expiry (unless this is a refresh call itself)
  if (!options.skipSessionRefresh && !isRefreshingSession && shouldRefreshSession()) {
    isRefreshingSession = true;
    try {
      await ensureSessionFresh();
    } finally {
      isRefreshingSession = false;
    }
  }

  const url = buildBackendUrl(path);
  const auth = getStoredAuth();

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth?.accessToken) {
    headers.set('Blade-Auth', `Bearer ${auth.accessToken}`);
  }

  // Language header — backend expects "Language" (not "Accept-Language")
  const lang = localStorage.getItem('language') || 'zh-CN';
  headers.set('Language', lang);
  headers.set('Accept-Language', lang);

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 240000; // 240s default (matches extension)
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      credentials: options.credentials ?? 'include',
      signal: controller.signal,
    });

    if (res.status === 401) {
      clearStoredAuth();
      window.location.href = '/';
      throw new Error('Unauthorized');
    }

    // Graceful 404 handling in non-production
    if (res.status === 404 && import.meta.env.MODE !== 'production') {
      console.warn(`[httpClient] 404 for ${path} (non-prod, returning null)`);
      return null as T;
    }

    const json = await res.json();
    if (res.ok && (json.code === 200 || json.code === 0 || json.success === true)) {
      return json.data as T;
    } else {
       throw new Error(json.msg || json.error || 'Request failed');
    }
  } catch(error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('Request Timeout');
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
