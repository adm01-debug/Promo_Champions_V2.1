import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

type Venda = { status: string; deleted_at: string | null };

const venda = (status: string, deleted_at: string | null = null): Venda => ({
  status,
  deleted_at,
});

const vendas: Venda[] = [
  venda('lead'),
  venda('prospecting'),
  venda('pending'),
  venda('qualified'),
  venda('completed'),
  venda('closed'),
  venda('lost'),
  venda('won', '2026-12-01T00:00:00Z'),
  // Passa do teto de 1000 linhas do PostgREST.
  ...Array.from({ length: 1000 }, () => venda('won')),
];

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => {
      let linhas = vendas;
      let faixa: [number, number] = [0, 999];
      const cadeia = {
        select: () => cadeia,
        order: () => cadeia,
        is: (coluna: keyof Venda, valor: null) => {
          linhas = linhas.filter(v => v[coluna] === valor);
          return cadeia;
        },
        range: (de: number, ate: number) => {
          faixa = [de, ate];
          return cadeia;
        },
        then: (ok: (r: unknown) => unknown) =>
          Promise.resolve({
            data: linhas.slice(faixa[0], faixa[1] + 1),
            error: null,
          }).then(ok),
      };
      return cadeia;
    },
  },
}));

const { useFunnelStatusCounts } = await import('./useFunnelStatusCounts');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

describe('useFunnelStatusCounts', () => {
  it('agrupa topo e ganhas, ignora excluídas e lê além de 1000 linhas', async () => {
    const { result } = renderHook(() => useFunnelStatusCounts(), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(result.current.data!.map(e => [e.stage, e.value])).toEqual([
      ['Leads', 3],
      ['Verified', 1],
      ['Proposal', 0],
      ['Sync', 0],
      ['Locked', 1002],
    ]);
  });
});
