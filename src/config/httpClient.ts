import { buildBackendUrl } from './api';
import { getStoredAuth, clearStoredAuth } from '@/services/authStorage';

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

export async function fetchBackend<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = buildBackendUrl(path);
  const auth = getStoredAuth();
  
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  
  if (auth?.accessToken) {
    headers.set('Blade-Auth', `bearer ${auth.accessToken}`);
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 30000;
  // Node doesn't strictly need globalThis, but it works in browser
  const timeoutId = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    });

    if (res.status === 401) {
      clearStoredAuth();
      window.location.href = '/';
      throw new Error('Unauthorized');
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
