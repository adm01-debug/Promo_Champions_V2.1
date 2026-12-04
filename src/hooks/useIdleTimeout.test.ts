import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useIdleTimeout, IDLE_TIMEOUT_MS, IDLE_WARNING_MS } from './useIdleTimeout';

describe('useIdleTimeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('não dispara timeout enquanto houver atividade', () => {
    const onTimeout = vi.fn();
    renderHook(() => useIdleTimeout({ enabled: true, onTimeout }));

    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 5000);
    });
    act(() => {
      window.dispatchEvent(new Event('mousedown'));
    });
    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 5000);
    });

    expect(onTimeout).not.toHaveBeenCalled();
  });

  it('emite aviso no último minuto e encerra após o limite', () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useIdleTimeout({ enabled: true, onTimeout }));

    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS);
    });

    expect(onTimeout).toHaveBeenCalledTimes(1);
    expect(result.current.showWarning).toBe(false);
  });

  it('mostra o aviso quando falta menos que warningMs', () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useIdleTimeout({ enabled: true, onTimeout }));

    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS - IDLE_WARNING_MS + 1000);
    });

    expect(result.current.showWarning).toBe(true);
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it('stayActive reinicia o contador e esconde o aviso', () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() => useIdleTimeout({ enabled: true, onTimeout }));

    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS - IDLE_WARNING_MS + 1000);
    });
    expect(result.current.showWarning).toBe(true);

    act(() => {
      result.current.stayActive();
    });
    expect(result.current.showWarning).toBe(false);

    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS - 5000);
    });
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it('não arma o timer quando desabilitado', () => {
    const onTimeout = vi.fn();
    renderHook(() => useIdleTimeout({ enabled: false, onTimeout }));

    act(() => {
      vi.advanceTimersByTime(IDLE_TIMEOUT_MS * 3);
    });

    expect(onTimeout).not.toHaveBeenCalled();
  });
});
