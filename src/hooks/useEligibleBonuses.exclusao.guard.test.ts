import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

/**
 * Guarda de regressao da etapa 070 (achado A-130): as duas consultas a `sales`
 * que decidem elegibilidade a premio precisam ignorar registro excluido
 * logicamente. Sem `.is('deleted_at', null)` uma venda excluida continua
 * contando para o marco de premiacao.
 */
const filters: string[] = [];

function makeChain(table: string): unknown {
  const chain: Record<string, unknown> = {};
  const pass = () => chain;
  for (const m of ['select', 'eq', 'gte', 'lte', 'or', 'order', 'head']) chain[m] = pass;
  chain.is = (column: string, value: unknown) => {
    filters.push(`${table}:${column}=${String(value)}`);
    return chain;
  };
  chain.maybeSingle = pass;
  chain.returns = pass;
  chain.then = (resolve: (v: unknown) => unknown) =>
    resolve({ data: [], error: null, count: 0 });
  return chain;
}

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (table: string) => makeChain(table) },
}));

const { useEligibleBonuses } = await import('./useEligibleBonuses');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

describe('useEligibleBonuses — exclusao logica (etapa 070)', () => {
  it('as duas consultas de sales ignoram registro excluido', async () => {
    filters.length = 0;
    const { result } = renderHook(() => useEligibleBonuses('sp-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const salesFilters = filters.filter(f => f.startsWith('sales:deleted_at=null'));
    expect(salesFilters.length).toBe(2);
  });
});
