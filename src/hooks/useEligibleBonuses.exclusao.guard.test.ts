import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

/**
 * Guarda de regressao da etapa 070 (achado A-130): as duas consultas a `sales`
 * que decidem elegibilidade a premio precisam ignorar registro excluido
 * logicamente. Sem `.is('deleted_at', null)` uma venda excluida continua
 * contando para o marco de premiacao na tela, enquanto o servidor
 * (`award_bonus_if_eligible`) ja a ignora desde 20261219110000.
 */
const filtros: string[] = [];

function makeChain(tabela: string): Record<string, unknown> {
  const chain: Record<string, unknown> = {};
  const passa = () => chain;
  for (const m of [
    'select',
    'eq',
    'gte',
    'lte',
    'or',
    'order',
    'head',
    'returns',
    'maybeSingle',
  ]) {
    chain[m] = passa;
  }
  chain.is = (coluna: string, valor: unknown) => {
    filtros.push(`${tabela}:${coluna}=${String(valor)}`);
    return chain;
  };
  chain.then = (resolve: (v: unknown) => unknown) =>
    resolve({ data: [], error: null, count: 0 });
  return chain;
}

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (tabela: string) => makeChain(tabela) },
}));

const { useEligibleBonuses } = await import('./useEligibleBonuses');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

describe('useEligibleBonuses — exclusao logica (etapa 070)', () => {
  it('as duas consultas de sales ignoram registro excluido', async () => {
    filtros.length = 0;
    const { result } = renderHook(() => useEligibleBonuses('sp-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const salesFiltrados = filtros.filter(f => f === 'sales:deleted_at=null');
    expect(salesFiltrados).toHaveLength(2);
  });
});
