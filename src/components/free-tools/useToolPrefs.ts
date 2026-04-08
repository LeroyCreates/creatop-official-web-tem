import { useCallback, useEffect, useState } from "react";

const FAVORITES_KEY = "creatop:free-tools:favorites";
const RECENTS_KEY = "creatop:free-tools:recents";
const RECENTS_MAX = 6;

const safeRead = (key: string): string[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string") : [];
  } catch {
    return [];
  }
};

const safeWrite = (key: string, value: string[]) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode — ignore */
  }
};

/**
 * Lightweight persistent prefs for the free-tools section:
 * - favorites (starred)
 * - recents (auto-tracked, FIFO, max 6)
 *
 * Synced across tabs via the `storage` event.
 */
export const useToolPrefs = () => {
  const [favorites, setFavorites] = useState<string[]>(() => safeRead(FAVORITES_KEY));
  const [recents, setRecents] = useState<string[]>(() => safeRead(RECENTS_KEY));

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === FAVORITES_KEY) setFavorites(safeRead(FAVORITES_KEY));
      if (e.key === RECENTS_KEY) setRecents(safeRead(RECENTS_KEY));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggleFavorite = useCallback((slug: string) => {
    setFavorites((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      safeWrite(FAVORITES_KEY, next);
      return next;
    });
  }, []);

  const trackRecent = useCallback((slug: string) => {
    setRecents((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, RECENTS_MAX);
      safeWrite(RECENTS_KEY, next);
      return next;
    });
  }, []);

  return { favorites, recents, toggleFavorite, trackRecent };
};
