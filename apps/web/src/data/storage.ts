// Keeps all data in this browser. Removed in phase 3, when Firestore takes over.

import type { AppData } from './appData';

export interface StorageAdapter {
  load(): AppData | null;
  save(data: AppData): void;
  clear(): void;
}

export class StorageFullError extends Error {
  constructor() {
    super(
      'Tarayıcı depolama alanı doldu. Bazı fotoğrafları kaldırmayı ya da demo verilerini sıfırlamayı deneyin.',
    );
  }
}

export class CorruptDataError extends Error {
  constructor() {
    super('Kayıtlı veriler okunamadı.');
  }
}

function looksLikeAppData(x: unknown): x is AppData {
  if (!x || typeof x !== 'object') return false;
  const d = x as Record<string, unknown>;
  return (
    d.version === 2 &&
    ['animals', 'care', 'stockItems', 'movements', 'events'].every((k) => Array.isArray(d[k]))
  );
}

/** Data from version 1 used other values. It was only sample data, so it is not converted. */
export const STORAGE_KEY = 'bakim-defteri:v2';

export function localStorageAdapter(key = STORAGE_KEY): StorageAdapter {
  return {
    load() {
      const raw = localStorage.getItem(key);
      if (raw == null) return null;
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new CorruptDataError();
      }
      if (!looksLikeAppData(parsed)) throw new CorruptDataError();
      return parsed;
    },
    save(data) {
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch (e) {
        if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22))
          throw new StorageFullError();
        throw e;
      }
    },
    clear() {
      localStorage.removeItem(key);
    },
  };
}

/** The name last typed as "Kaydı giren" on this device. Not an account. */
const BY_KEY = 'bakim-defteri:kaydi-giren';
export const rememberedName = {
  get: () => localStorage.getItem(BY_KEY) ?? '',
  set: (name: string) => {
    const n = name.trim();
    if (n) localStorage.setItem(BY_KEY, n);
  },
};
