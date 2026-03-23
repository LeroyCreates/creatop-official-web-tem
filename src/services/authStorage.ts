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

function normalizeExpire(expiredAt?: number | string | null): number | null {
  if (!expiredAt) return null;
  if (typeof expiredAt === 'number') return expiredAt;
  const ts = new Date(expiredAt).getTime();
  return Number.isNaN(ts) ? null : ts;
}

export function saveAuth(payload: StoredAuthPayload): void {
  try {
    const data = {
      ...payload,
      expiredAt: normalizeExpire(payload.expiredAt),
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
