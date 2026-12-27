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
import type { AppData } from './appData';
import { errorText } from '../lib/errorText';
import { createSeed } from './seed';
import { CorruptDataError, StorageFullError, type StorageAdapter } from './storage';

type LoadState = { status: 'ready'; data: AppData } | { status: 'error'; message: string };

interface Toast {
  id: number;
  message: string;
  tone: 'ok' | 'error';
  canUndo: boolean;
}

type Change = (data: AppData) => AppData;

interface DataApi {
  data: AppData;
  /**
   * Runs a command and saves the result. Rule errors are thrown to the caller, so
   * forms can show them next to the field; storage errors are shown here.
   * `undo` is a command that cancels this one, so later changes are kept.
   * Returns true if the data was saved.
   */
  apply: (fn: Change, message?: string, opts?: { undo?: Change }) => boolean;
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
  const undoChange = useRef<Change | null>(null);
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
      undoChange.current = opts?.undo ?? null;
      if (message) show(message, 'ok', Boolean(opts?.undo));
      return true;
    },
    [commit, show],
  );

  const undo = useCallback(() => {
    const change = undoChange.current;
    const data = dataRef.current;
    if (!change || !data) return;
    undoChange.current = null;
    try {
      commit(change(data));
      show('İşlem geri alındı.', 'ok', false);
    } catch (e) {
      const text = errorText(e);
      const reason = text && (Object.values(text.fields)[0] ?? text.message);
      show(reason ?? 'Geri alma başarısız oldu.', 'error', false);
    }
  }, [commit, show]);

  const resetDemo = useCallback(() => {
    adapter.clear();
    const seed = createSeed();
    try {
      commit(seed);
      undoChange.current = null;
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
