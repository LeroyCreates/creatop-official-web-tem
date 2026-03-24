import { buildBackendUrl } from '@/config/api';

export interface StoredAuthPayload {
  accessToken: string;
  refreshToken?: string;
  expiredAt?: number | null;
  userName?: string;
  userEmail?: string;
  avatar?: string;
  planRoleId?: string;
}

const STORAGE_KEY = 'creatopAuth';

/** 7-day session duration (matches extension) */
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

/** Refresh when within 24 hours of expiry */
const REFRESH_THRESHOLD_MS = 24 * 60 * 60 * 1000;

/** Module-level flag to prevent concurrent refresh loops */
let isRefreshing = false;

function normalizeExpire(expiredAt?: number | string | null): number | null {
  if (!expiredAt) return null;
  if (typeof expiredAt === 'number') return expiredAt;
  const ts = new Date(expiredAt).getTime();
  return Number.isNaN(ts) ? null : ts;
}

/** Validate JWT format: must start with "eyJ" and have 3 dot-separated segments */
export function isValidJwt(token: string): boolean {
  if (!token || !token.startsWith('eyJ')) return false;
  return token.split('.').length === 3;
}

export function saveAuth(payload: StoredAuthPayload): void {
  try {
    let expiredAt = normalizeExpire(payload.expiredAt);
    const maxExpiry = Date.now() + SESSION_DURATION_MS;

    // Force 7-day session: clamp or set
    if (!expiredAt || expiredAt > maxExpiry) {
      expiredAt = maxExpiry;
    }

    const data = {
      ...payload,
      expiredAt,
      updatedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('[AuthStorage] Failed to save auth:', error);
  }
}

export function getStoredAuth(): StoredAuthPayload | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const auth: StoredAuthPayload & { updatedAt?: number } = JSON.parse(raw);
    if (!auth?.accessToken) return null;

    // Reject invalid JWT tokens
    if (!isValidJwt(auth.accessToken)) {
      console.warn('[AuthStorage] Invalid JWT format, clearing');
      clearStoredAuth();
      return null;
    }

    const expiredAt = normalizeExpire(auth.expiredAt);
    if (expiredAt && Date.now() > expiredAt) {
      clearStoredAuth();
      return null;
    }
    return auth;
  } catch (error) {
    console.warn('[AuthStorage] Failed to read auth:', error);
    return null;
  }
}

export function clearStoredAuth(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('[AuthStorage] Failed to clear auth:', error);
  }
}

/** Check if session should be refreshed (within 24h of expiry) */
export function shouldRefreshSession(): boolean {
  const auth = getStoredAuth();
  if (!auth?.expiredAt) return false;
  const expiredAt = normalizeExpire(auth.expiredAt);
  if (!expiredAt) return false;
  return expiredAt - Date.now() < REFRESH_THRESHOLD_MS;
}

/** Refresh the session by calling /auth/refreshToken */
export async function refreshSession(): Promise<StoredAuthPayload | null> {
  const auth = getStoredAuth();
  if (!auth?.accessToken) return null;

  try {
    const url = buildBackendUrl('/auth/refreshToken');
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Blade-Auth': `bearer ${auth.accessToken}`,
      },
    });

    if (!res.ok) {
      if (res.status === 401) {
        clearStoredAuth();
        return null;
      }
      throw new Error(`Refresh failed: ${res.status}`);
    }

    const json = await res.json();
    if (json.code === 200 || json.code === 0 || json.success === true) {
      const data = json.data;
      const newPayload: StoredAuthPayload = {
        ...auth,
        accessToken: data.accessToken || auth.accessToken,
        refreshToken: data.refreshToken || auth.refreshToken,
        expiredAt: data.expiredAt || undefined,
      };
      saveAuth(newPayload);
      return newPayload;
    }
    return null;
  } catch (error) {
    console.warn('[AuthStorage] Session refresh failed:', error);
    return null;
  }
}

/** Ensure session is fresh; auto-refresh if near expiry. Prevents concurrent calls. */
export async function ensureSessionFresh(): Promise<boolean> {
  if (!shouldRefreshSession()) return true;
  if (isRefreshing) return true; // Another call already refreshing

  isRefreshing = true;
  try {
    const result = await refreshSession();
    return result !== null;
  } finally {
    isRefreshing = false;
  }
}
