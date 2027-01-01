import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

/**
 * E390: o painel de motivos de perda lia só `sales.loss_reason`. Orçamento
 * rejeitado/expirado SEM venda ligada (sale_id nulo) não tem onde gravar a
 * perda na venda, então o motivo nunca chegava ao relatório. Estes testes
 * exigem que as duas fontes sejam somadas.
 */
const tabelas = vi.hoisted(() => ({
  sales: [] as Record<string, unknown>[],
  quotes: [] as Record<string, unknown>[],
}));

vi.mock('@/integrations/supabase/client', () => {
  const make = (tabela: 'sales' | 'quotes') => {
    const q: Record<string, unknown> = {};
    const chain = () => q;
    Object.assign(q, {
      select: chain,
      in: chain,
      is: chain,
      gte: chain,
      limit: chain,
      then: (resolve: (v: unknown) => unknown) =>
        Promise.resolve({ data: tabelas[tabela], error: null }).then(resolve),
    });
    return q;
  };
  return { supabase: { from: (t: 'sales' | 'quotes') => make(t) } };
});

import { useVendasPerdidas } from './useObjecoesCriticas';

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
  );
}

describe('useVendasPerdidas (E390)', () => {
  it('soma o orcamento perdido sem venda ligada as perdas das vendas', async () => {
    tabelas.sales = [
      {
        loss_reason: 'Valor',
        competitor_name: 'Concorrente X',
        closed_at: '2026-12-28T10:00:00.000Z',
        created_at: '2026-12-20T10:00:00.000Z',
      },
    ];
    tabelas.quotes = [
      {
        rejection_reason: 'Prazo',
        rejected_at: '2026-12-29T10:00:00.000Z',
        created_at: '2026-12-27T10:00:00.000Z',
      },
      // Orcamento vencido sem `rejected_at`: a data da perda cai no created_at.
      {
        rejection_reason: 'Sem resposta',
        rejected_at: null,
        created_at: '2026-12-30T10:00:00.000Z',
      },
    ];

    const { result } = renderHook(() => useVendasPerdidas(), { wrapper: montar() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([
      {
        loss_reason: 'Valor',
        competitor_name: 'Concorrente X',
        data: '2026-12-28T10:00:00.000Z',
      },
      { loss_reason: 'Prazo', competitor_name: null, data: '2026-12-29T10:00:00.000Z' },
      {
        loss_reason: 'Sem resposta',
        competitor_name: null,
        data: '2026-12-30T10:00:00.000Z',
      },
    ]);
  });
});
