// Kalıcılık katmanı. Uygulamanın geri kalanı yalnızca StorageAdapter arayüzünü
// bilir. Gerçek bir veritabanına geçerken (ör. Supabase/PostgreSQL) bu dosyaya
// yeni bir adapter eklemek ve DataProvider'a onu vermek yeterli olur.

import type { AppData } from '@bakim-defteri/domain/types';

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
    d.version === 1 &&
    ['animals', 'care', 'stockItems', 'movements', 'events'].every((k) => Array.isArray(d[k]))
  );
}

export function localStorageAdapter(key = 'bakim-defteri:v1'): StorageAdapter {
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

/** Bu cihazda son kullanılan "Kaydı giren" adı. Hesap sistemi değildir. */
const BY_KEY = 'bakim-defteri:kaydi-giren';
export const rememberedName = {
  get: () => localStorage.getItem(BY_KEY) ?? '',
  set: (name: string) => {
    const n = name.trim();
    if (n) localStorage.setItem(BY_KEY, n);
  },
};
