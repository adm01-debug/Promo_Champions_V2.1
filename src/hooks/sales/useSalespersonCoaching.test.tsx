import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const estado = vi.hoisted(() => ({
  salespeople: {
    data: { id: 'sp1', name: 'Ana', avatar_url: null } as unknown,
    error: null as { message: string } | null,
  },
  sales: { data: [] as unknown, error: null as { message: string } | null },
  outcomesPorVendedor: { data: [] as unknown, error: null as { message: string } | null },
  outcomesTime: { data: [] as unknown, error: null as { message: string } | null },
  activities: { data: [] as unknown, error: null as { message: string } | null },
  dealOutcomesChamadas: 0,
}));

vi.mock('@/integrations/supabase/client', () => {
  const from = (tabela: string) => {
    const chain: Record<string, unknown> = {};
    const resolver = () => {
      if (tabela === 'salespeople') return Promise.resolve(estado.salespeople);
      if (tabela === 'sales') return Promise.resolve(estado.sales);
      if (tabela === 'activities') return Promise.resolve(estado.activities);
      if (tabela === 'deal_outcomes') {
        estado.dealOutcomesChamadas += 1;
        return Promise.resolve(
          estado.dealOutcomesChamadas === 1
            ? estado.outcomesPorVendedor
            : estado.outcomesTime
        );
      }
      return Promise.resolve({ data: null, error: null });
    };
    Object.assign(chain, {
      select: () => chain,
      eq: () => chain,
      is: () => chain,
      order: () => chain,
      limit: () => chain,
      range: () => resolver(),
      single: () => resolver(),
      then: (onFulfilled: (v: unknown) => unknown) => resolver().then(onFulfilled),
    });
    return chain;
  };
  return { supabase: { from } };
});

import { useSalespersonCoaching } from './useSalespersonCoaching';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useSalespersonCoaching', () => {
  beforeEach(() => {
    estado.salespeople = {
      data: { id: 'sp1', name: 'Ana', avatar_url: null },
      error: null,
    };
    estado.sales = { data: [], error: null };
    estado.outcomesPorVendedor = { data: [], error: null };
    estado.outcomesTime = { data: [], error: null };
    estado.activities = { data: [], error: null };
    estado.dealOutcomesChamadas = 0;
  });

  it('propaga falha de leitura de vendas em vez de engolir o erro', async () => {
    estado.sales = { data: null, error: { message: 'timeout' } };

    const { result } = renderHook(() => useSalespersonCoaching('sp1'), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('propaga falha de leitura do vendedor em vez de retornar null silenciosamente', async () => {
    estado.salespeople = { data: null, error: { message: 'not found' } };

    const { result } = renderHook(() => useSalespersonCoaching('sp1'), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('leitura bem-sucedida retorna os dados de coaching normalmente', async () => {
    const { result } = renderHook(() => useSalespersonCoaching('sp1'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.salesperson.name).toBe('Ana');
    expect(result.current.isError).toBe(false);
  });
});
