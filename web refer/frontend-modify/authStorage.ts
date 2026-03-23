export interface StoredAuthPayload {
  accessToken: string;
  refreshToken?: string;
  expiredAt?: number | string | null;
  userName?: string;
  userEmail?: string;
  planRoleId?: string;
  [key: string]: unknown;
}

const STORAGE_KEY = 'creatopAuth';

function getChromeStorage() {
  if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
    return chrome.storage.local;
  }
  return null;
}

function normalizeExpire(expiredAt?: number | string | null): number | null {
  if (!expiredAt) {
    return null;
  }
  if (typeof expiredAt === 'number') {
    return expiredAt;
  }
  const ts = new Date(expiredAt).getTime();
  return Number.isNaN(ts) ? null : ts;
}

export async function saveAuth(payload: StoredAuthPayload): Promise<void> {
  const storage = getChromeStorage();
  if (!storage) {
    console.warn('[AuthStorage] chrome.storage.local 不可用，跳过持久化');
    return;
  }
  try {
    const data = {
      ...payload,
      expiredAt: normalizeExpire(payload.expiredAt),
      updatedAt: Date.now(),
    };
    await new Promise<void>((resolve, reject) => {
      storage.set({ [STORAGE_KEY]: data }, () => {
        if (chrome.runtime?.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  } catch (error) {
    console.warn('[AuthStorage] 保存认证信息失败:', error);
  }
}

export async function getStoredAuth(): Promise<StoredAuthPayload | null> {
  const storage = getChromeStorage();
  if (!storage) {
    return null;
  }
  try {
    const result = await new Promise<Record<string, StoredAuthPayload | undefined>>((resolve, reject) => {
      storage.get(STORAGE_KEY, (items) => {
        if (chrome.runtime?.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(items as Record<string, StoredAuthPayload | undefined>);
        }
      });
    });
    const auth = result?.[STORAGE_KEY];
    if (!auth?.accessToken) {
      return null;
    }
    const expiredAt = normalizeExpire(auth.expiredAt);
    if (expiredAt && Date.now() > expiredAt) {
      await clearStoredAuth();
      return null;
    }
    return auth;
  } catch (error) {
    console.warn('[AuthStorage] 读取认证信息失败:', error);
    return null;
  }
}

export async function clearStoredAuth(): Promise<void> {
  const storage = getChromeStorage();
  if (!storage) {
    return;
  }
  try {
    await new Promise<void>((resolve, reject) => {
      storage.remove(STORAGE_KEY, () => {
        if (chrome.runtime?.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  } catch (error) {
    console.warn('[AuthStorage] 清除认证信息失败:', error);
  }
}
