import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

type Handler = () => void;
const handlers: Handler[] = [];
const tables: string[] = [];
const onSpy = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
    channel: vi.fn(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const channel: any = {};
      channel.on = (_event: string, filter: { table: string }, cb: Handler) => {
        onSpy(filter.table);
        tables.push(filter.table);
        handlers.push(cb);
        return channel;
      };
      channel.subscribe = () => channel;
      return channel;
    }),
    removeChannel: vi.fn(),
  },
}));

vi.mock('@/lib/errorTracking', () => ({ captureException: vi.fn() }));

import { useDashboardKPIs } from '../useDashboardKPIs';

let queryClient: QueryClient;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('useDashboardKPIs — assinaturas em tempo real (etapa 170)', () => {
  beforeEach(() => {
    handlers.length = 0;
    tables.length = 0;
    onSpy.mockClear();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('assina uma vez por tabela, em vez de seis listeners', () => {
    renderHook(() => useDashboardKPIs(), { wrapper });
    expect(tables.sort()).toEqual(['daily_metrics', 'sales']);
  });

  it('coalesce a rajada de eventos em uma unica invalidacao de cache', () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
    renderHook(() => useDashboardKPIs(), { wrapper });

    // Duas gravacoes em lote = 6 eventos no mesmo canal.
    handlers.forEach(h => h());
    handlers.forEach(h => h());
    expect(invalidate).not.toHaveBeenCalled();

    vi.advanceTimersByTime(799);
    expect(invalidate).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['dashboard-kpis'] });

    // Evento chega depois da janela: nova invalidacao, novamente uma so.
    handlers[0]();
    vi.advanceTimersByTime(800);
    expect(invalidate).toHaveBeenCalledTimes(2);
  });
});
