import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const porStatus = [
  { status: 'pending', deals: 1, valor: 10 },
  { status: 'proposal', deals: 2, valor: 20 },
  { status: 'completed', deals: 1, valor: 100 },
  { status: 'won', deals: 3, valor: 300 },
  { status: 'closed', deals: 2, valor: 200 },
  { status: 'lost', deals: 5, valor: 500 },
];

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({ in: () => Promise.resolve({ data: [{ id: 'c1' }] }) }),
    }),
    // Como a bi_vendas_por_status: só devolve os status pedidos.
    rpc: (_fn: string, args: { p_statuses: string[] }) =>
      Promise.resolve({
        data: porStatus.filter(r => args.p_statuses.includes(r.status)),
        error: null,
      }),
  },
}));

const { useCloserPipeline } = await import('./useCloserMetrics');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

describe('useCloserPipeline', () => {
  it('soma completed, won e closed na barra Fechados', async () => {
    const { result } = renderHook(() => useCloserPipeline(), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());

    const barras = Object.fromEntries(
      result.current.data!.map(b => [b.stage, [b.count, b.value]])
    );
    expect(barras['Fechados']).toEqual([6, 600]);
    expect(barras['Proposta']).toEqual([2, 20]);
    expect(barras['Orçamentos Pendentes']).toEqual([1, 10]);
  });
});
