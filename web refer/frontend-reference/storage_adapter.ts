// Chrome Extension Storage Adapter
interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export class ChromeStorageAdapter implements StorageAdapter {
  async getItem(key: string): Promise<string | null> {
    try {
      // 检查是否在Chrome Extension环境中
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        const result = await chrome.storage.local.get(key);
        return result[key] || null;
      } else {
        // 回退到localStorage（用于开发环境）
        return localStorage.getItem(key);
      }
    } catch (error) {
      console.error('ChromeStorage getItem error:', error);
      return null;
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.set({ [key]: value });
      } else {
        localStorage.setItem(key, value);
      }
    } catch (error) {
      console.error('ChromeStorage setItem error:', error);
      throw error;
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await chrome.storage.local.remove(key);
      } else {
        localStorage.removeItem(key);
      }
    } catch (error) {
      console.error('ChromeStorage removeItem error:', error);
      throw error;
    }
  }
}

// 创建单例实例
export const chromeStorageAdapter = new ChromeStorageAdapter();