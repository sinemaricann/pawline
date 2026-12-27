import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AppData } from '@bakim-defteri/domain/types';
import { createSeed } from './seed';
import { CorruptDataError, StorageFullError, type StorageAdapter } from './storage';

type LoadState = { status: 'ready'; data: AppData } | { status: 'error'; message: string };

interface Toast {
  id: number;
  message: string;
  tone: 'ok' | 'error';
  canUndo: boolean;
}

interface DataApi {
  data: AppData;
  /**
   * Bir iş kuralını uygular ve kaydeder. ValidationError çağırana geri fırlatılır
   * (formlar alan hatalarını gösterir); depolama hataları burada yakalanıp bildirilir.
   * Başarılı olursa true döner.
   */
  apply: (fn: (d: AppData) => AppData, message?: string, opts?: { undoable?: boolean }) => boolean;
  resetDemo: () => void;
  toast: Toast | null;
  dismissToast: () => void;
  undo: () => void;
  notify: (message: string, tone?: Toast['tone']) => void;
}

const Ctx = createContext<DataApi | null>(null);

function initialLoad(adapter: StorageAdapter): LoadState {
  try {
    const stored = adapter.load();
    if (stored) return { status: 'ready', data: stored };
    const seed = createSeed();
    adapter.save(seed);
    return { status: 'ready', data: seed };
  } catch (e) {
    return {
      status: 'error',
      message:
        e instanceof CorruptDataError
          ? e.message
          : 'Veriler yüklenirken beklenmeyen bir sorun oluştu.',
    };
  }
}

export function DataProvider({
  adapter,
  children,
}: {
  adapter: StorageAdapter;
  children: ReactNode;
}) {
  const [state, setState] = useState<LoadState>(() => initialLoad(adapter));
  const [toast, setToast] = useState<Toast | null>(null);
  const undoSnapshot = useRef<AppData | null>(null);
  const dataRef = useRef<AppData | null>(state.status === 'ready' ? state.data : null);
  const toastSeq = useRef(0);

  const show = useCallback((message: string, tone: Toast['tone'], canUndo: boolean) => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, message, tone, canUndo });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(
      () => setToast((cur) => (cur?.id === toast.id ? null : cur)),
      toast.canUndo ? 7000 : 4500,
    );
    return () => clearTimeout(t);
  }, [toast]);

  const commit = useCallback(
    (next: AppData) => {
      adapter.save(next);
      dataRef.current = next;
      setState({ status: 'ready', data: next });
    },
    [adapter],
  );

  const apply = useCallback<DataApi['apply']>(
    (fn, message, opts) => {
      const prev = dataRef.current;
      if (!prev) return false;
      const next = fn(prev); // ValidationError burada çağırana gider
      if (next === prev) return true;
      try {
        commit(next);
      } catch (e) {
        show(
          e instanceof StorageFullError ? e.message : 'Kayıt kaydedilemedi. Lütfen tekrar deneyin.',
          'error',
          false,
        );
        return false;
      }
      undoSnapshot.current = opts?.undoable ? prev : null;
      if (message) show(message, 'ok', Boolean(opts?.undoable));
      return true;
    },
    [commit, show],
  );

  const undo = useCallback(() => {
    const snap = undoSnapshot.current;
    if (!snap) return;
    try {
      commit(snap);
      undoSnapshot.current = null;
      show('İşlem geri alındı.', 'ok', false);
    } catch {
      show('Geri alma başarısız oldu.', 'error', false);
    }
  }, [commit, show]);

  const resetDemo = useCallback(() => {
    adapter.clear();
    const seed = createSeed();
    try {
      commit(seed);
      undoSnapshot.current = null;
      show('Demo verileri bugünün tarihine göre yeniden oluşturuldu.', 'ok', false);
    } catch {
      show('Demo verileri sıfırlanamadı.', 'error', false);
    }
  }, [adapter, commit, show]);

  const api = useMemo<DataApi | null>(
    () =>
      state.status === 'ready'
        ? {
            data: state.data,
            apply,
            resetDemo,
            toast,
            dismissToast: () => setToast(null),
            undo,
            notify: (m, tone = 'ok') => show(m, tone, false),
          }
        : null,
    [state, apply, resetDemo, toast, undo, show],
  );

  if (state.status === 'error') {
    return (
      <div className="fatal">
        <h1>Bakım Defteri açılamadı</h1>
        <p>{state.message} Bu tarayıcıdaki demo verileri bozulmuş olabilir.</p>
        <p>Demo verilerini sıfırlarsanız bu cihazdaki tüm örnek kayıtlar yeniden oluşturulur.</p>
        <button
          className="btn btn-primary"
          onClick={() => {
            adapter.clear();
            setState(initialLoad(adapter));
          }}
        >
          Demo verilerini sıfırla
        </button>
      </div>
    );
  }

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useData(): DataApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData, DataProvider içinde kullanılmalı.');
  return v;
}
