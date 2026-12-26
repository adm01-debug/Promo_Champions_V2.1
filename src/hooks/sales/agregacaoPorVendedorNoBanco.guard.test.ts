import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Linha = Record<string, unknown>;

const tabelas: Record<string, Linha[]> = {};
const rpcs: Record<string, Linha[]> = {};
const rpcChamadas: { fn: string; args: Record<string, unknown> }[] = [];
const tabelasLidas: string[] = [];

function encadeavel(linhas: Linha[]) {
  const resolvida = Promise.resolve({ data: linhas, error: null });
  const cadeia: Record<string, unknown> = {
    select: () => cadeia,
    eq: () => cadeia,
    neq: () => cadeia,
    in: () => cadeia,
    gte: () => cadeia,
    lte: () => cadeia,
    gt: () => cadeia,
    lt: () => cadeia,
    order: () => cadeia,
    limit: () => cadeia,
    single: () => Promise.resolve({ data: linhas[0] ?? null, error: null }),
    maybeSingle: () => Promise.resolve({ data: linhas[0] ?? null, error: null }),
    then: (ok: unknown, falha: unknown) => resolvida.then(ok as never, falha as never),
  };
  return cadeia;
}

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      tabelasLidas.push(tabela);
      return encadeavel(tabelas[tabela] ?? []);
    },
    rpc: (fn: string, args: Record<string, unknown>) => {
      rpcChamadas.push({ fn, args });
      return Promise.resolve({ data: rpcs[fn] ?? [], error: null });
    },
  },
}));

const { useSalespeopleRanking } = await import('./useSalespeople');
const { useTopClosers } = await import('../useCloserMetrics');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

const vendedor = {
  id: 'sp1',
  name: 'Ana',
  email: 'ana@exemplo.com',
  role: 'closer',
  is_active: true,
  commission_rate: 5,
  user_id: null,
  created_at: '2026-01-01T00:00:00Z',
};

describe('agregacao de vendas no banco (etapa 165)', () => {
  beforeEach(() => {
    Object.keys(tabelas).forEach(k => delete tabelas[k]);
    Object.keys(rpcs).forEach(k => delete rpcs[k]);
    rpcChamadas.length = 0;
    tabelasLidas.length = 0;
  });

  it('ranking soma as linhas ja agregadas e nao baixa a tabela sales', async () => {
    tabelas.salespeople = [vendedor];
    tabelas.sales_goals = [];
    rpcs.bi_vendas_por_status = [
      { vendedor_id: 'sp1', status: 'completed', deals: 2, valor: 1000 },
      { vendedor_id: 'sp1', status: 'won', deals: 1, valor: 500 },
      { vendedor_id: null, status: 'won', deals: 4, valor: 999 },
    ];
    rpcs.fn_commission_rates_for_salespeople = [];

    const { result } = renderHook(() => useSalespeopleRanking('month'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const chamada = rpcChamadas.find(c => c.fn === 'bi_vendas_por_status');
    expect(chamada).toBeDefined();
    expect(chamada!.args).toMatchObject({
      p_desde: expect.any(String),
      p_ate: expect.any(String),
      p_statuses: ['completed', 'won', 'closed'],
    });

    const ranking = result.current.data as {
      id: string;
      totalSales: number;
      completedSales: number;
      commission: number;
    }[];
    expect(ranking[0]).toMatchObject({
      id: 'sp1',
      totalSales: 1500,
      completedSales: 3,
      commission: 60, // sem regra: padrao de 4%, nunca o cadastro
    });
    expect(tabelasLidas).not.toContain('sales');
  });

  it('top closers usa a agregacao por cliente e ignora venda sem vendedor', async () => {
    tabelas.salespeople = [vendedor];
    rpcs.bi_vendas_ganhas_por_cliente = [
      { cliente: 'Cliente A', vendedor_id: 'sp1', compras: 2, valor: 600 },
      { cliente: 'Cliente B', vendedor_id: 'sp1', compras: 1, valor: 300 },
      { cliente: 'Cliente C', vendedor_id: null, compras: 5, valor: 5000 },
    ];

    const { result } = renderHook(() => useTopClosers(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(rpcChamadas.some(c => c.fn === 'bi_vendas_ganhas_por_cliente')).toBe(true);
    const top = result.current.data as {
      id: string;
      closedDeals: number;
      closedValue: number;
    }[];
    expect(top[0]).toMatchObject({ id: 'sp1', closedDeals: 3, closedValue: 900 });
    expect(tabelasLidas).not.toContain('sales');
  });
});
