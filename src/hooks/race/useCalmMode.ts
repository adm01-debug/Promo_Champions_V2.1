import { useCallback, useEffect, useState } from 'react';
import { emitirPreferenciaDaArena } from './racePreferences';

const STORAGE_KEY = 'race_calm_mode';
const EVENT = 'race-calm-mode-change';

function read(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(STORAGE_KEY) === '1';
}

/**
 * Modo Calm: desliga partículas, screen-shake, fireworks, neon trails, exhaust.
 * Mantém todas as informações textuais. Persistido em localStorage.
 *
 * `enabled=false` deixa o estado local mas não assina nada — usado por quem já
 * está dentro do `RaceCalmProvider` e não precisa de uma segunda instância.
 */
export function useCalmMode(enabled = true) {
  const [calm, setCalm] = useState<boolean>(read);

  useEffect(() => {
    if (!enabled) return;

    const handler = () => setCalm(read());
    const storageHandler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) handler();
    };
    window.addEventListener(EVENT, handler);
    window.addEventListener('storage', storageHandler);
    return () => {
      window.removeEventListener(EVENT, handler);
      window.removeEventListener('storage', storageHandler);
    };
  }, [enabled]);

  const toggle = useCallback(() => {
    setCalm(prev => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
        window.dispatchEvent(new CustomEvent(EVENT));
        emitirPreferenciaDaArena({ calm_mode: next });
      } catch {
        /* noop */
      }
      return next;
    });
  }, []);

  const setCalmMode = useCallback((v: boolean) => {
    setCalm(v);
    try {
      window.localStorage.setItem(STORAGE_KEY, v ? '1' : '0');
      window.dispatchEvent(new CustomEvent(EVENT));
      emitirPreferenciaDaArena({ calm_mode: v });
    } catch {
      /* noop */
    }
  }, []);

  return { calm, toggle, setCalmMode };
}
