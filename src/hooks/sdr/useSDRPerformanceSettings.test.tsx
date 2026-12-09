import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  linha: null as unknown,
  erro: null as { message: string } | null,
  insert: vi.fn(),
  update: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u1' } } }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          limit: () => ({
            maybeSingle: () => Promise.resolve({ data: db.linha, error: db.erro }),
          }),
        }),
      }),
      insert: (v: unknown) => {
        db.insert(v);
        return Promise.resolve({ error: null });
      },
      update: (v: unknown) => {
        db.update(v);
        return { eq: () => Promise.resolve({ error: null }) };
      },
    }),
  },
}));

import { useSDRPerformanceSettings } from './useSDRPerformanceSettings';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

describe('useSDRPerformanceSettings', () => {
  beforeEach(() => {
    window.localStorage.clear();
    db.linha = null;
    db.erro = null;
    db.insert.mockReset();
    db.update.mockReset();
  });

  it('sem linha: padrão 40% com alerta ligado', async () => {
    const { result } = renderHook(() => useSDRPerformanceSettings(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.rejectionThreshold).toBe(40);
    expect(result.current.mixAlertEnabled).toBe(true);
  });

  it('sem linha: aproveita o limite antigo do localStorage', async () => {
    window.localStorage.setItem('sdr_rejection_threshold', '25');
    const { result } = renderHook(() => useSDRPerformanceSettings(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.rejectionThreshold).toBe(25);
  });

  it('com linha: usa o banco e atualiza em vez de inserir', async () => {
    db.linha = {
      id: 'p1',
      rejection_rate_threshold: 55,
      outcome_mix_alert_enabled: false,
    };
    const { result } = renderHook(() => useSDRPerformanceSettings(), { wrapper });
    await waitFor(() => expect(result.current.rejectionThreshold).toBe(55));
    expect(result.current.mixAlertEnabled).toBe(false);
    await act(async () => {
      await result.current.salvar.mutateAsync({ mixAlertEnabled: true });
    });
    expect(db.update).toHaveBeenCalledWith({ outcome_mix_alert_enabled: true });
    expect(db.insert).not.toHaveBeenCalled();
  });

  it('sem linha: a primeira gravação insere levando o limite vigente', async () => {
    const { result } = renderHook(() => useSDRPerformanceSettings(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.salvar.mutateAsync({ mixAlertEnabled: false });
    });
    expect(db.insert).toHaveBeenCalledWith({
      user_id: 'u1',
      rejection_rate_threshold: 40,
      outcome_mix_alert_enabled: false,
    });
  });

  it('erro de leitura marca isError', async () => {
    db.erro = { message: 'boom' };
    const { result } = renderHook(() => useSDRPerformanceSettings(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
