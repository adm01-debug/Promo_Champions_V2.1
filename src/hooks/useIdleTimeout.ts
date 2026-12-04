import { useEffect, useRef, useState } from 'react';

export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const IDLE_WARNING_MS = 60 * 1000;

const ACTIVITY_EVENTS = [
  'mousedown',
  'keydown',
  'touchstart',
  'scroll',
  'visibilitychange',
] as const;

interface UseIdleTimeoutOptions {
  enabled: boolean;
  onTimeout: () => void;
  timeoutMs?: number;
  warningMs?: number;
}

/**
 * Encerra a sessão após `timeoutMs` sem interação do usuário (padrão 30 min).
 * Emite `showWarning` no último minuto para a UI avisar antes do logout.
 */
export function useIdleTimeout({
  enabled,
  onTimeout,
  timeoutMs = IDLE_TIMEOUT_MS,
  warningMs = IDLE_WARNING_MS,
}: UseIdleTimeoutOptions) {
  const [showWarning, setShowWarning] = useState(false);
  const lastActivityRef = useRef(Date.now());
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  useEffect(() => {
    if (!enabled) {
      setShowWarning(false);
      return;
    }

    lastActivityRef.current = Date.now();
    let timedOut = false;

    const registerActivity = () => {
      if (document.visibilityState === 'hidden') return;
      lastActivityRef.current = Date.now();
      setShowWarning(prev => (prev ? false : prev));
    };

    ACTIVITY_EVENTS.forEach(event =>
      window.addEventListener(event, registerActivity, { passive: true })
    );

    const interval = window.setInterval(() => {
      if (timedOut) return;
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= timeoutMs) {
        timedOut = true;
        window.clearInterval(interval);
        setShowWarning(false);
        onTimeoutRef.current();
        return;
      }
      setShowWarning(idleMs >= timeoutMs - warningMs);
    }, 1000);

    return () => {
      ACTIVITY_EVENTS.forEach(event =>
        window.removeEventListener(event, registerActivity)
      );
      window.clearInterval(interval);
    };
  }, [enabled, timeoutMs, warningMs]);

  const stayActive = () => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);
  };

  return { showWarning, stayActive };
}
