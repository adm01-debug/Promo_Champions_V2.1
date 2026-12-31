import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Linha = Record<string, unknown>;

const tabelas: Record<string, Linha[]> = {};
const rpcs: Record<string, Linha[]> = {};
const rpcChamadas: { fn: string; args: Record<string, unknown> }[] = [];
const rpcComErro = new Set<string>();

function encadeavel(linhas: Linha[]) {
  const resolvida = Promise.resolve({ data: linhas, error: null });
  const cadeia: Record<string, unknown> = {
    select: () => cadeia,
    eq: () => cadeia,
    is: () => cadeia,
    in: () => cadeia,
    gte: () => cadeia,
    range: () => cadeia,
    order: () => cadeia,
    then: (ok: unknown, falha: unknown) => resolvida.then(ok as never, falha as never),
  };
  return cadeia;
}

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => encadeavel(tabelas[tabela] ?? []),
    rpc: (fn: string, args: Record<string, unknown>) => {
      rpcChamadas.push({ fn, args });
      if (rpcComErro.has(fn)) {
        return Promise.resolve({ data: null, error: { message: 'sem permissao' } });
      }
      return Promise.resolve({ data: rpcs[fn] ?? [], error: null });
    },
  },
}));

const { useROIDashboard } = await import('./useROIDashboard');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

// Taxa do cadastro = 10 (padrao digitado a mao), regra vigente no banco = 5.
const vendedor = {
  id: 'sp1',
  name: 'Ana',
  role: 'closer',
  commission_rate: 10,
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
};

describe('ROI por Vendedor: comissao pela regra que o banco paga (EXP-03)', () => {
  beforeEach(() => {
    Object.keys(tabelas).forEach(k => delete tabelas[k]);
    Object.keys(rpcs).forEach(k => delete rpcs[k]);
    rpcChamadas.length = 0;
    rpcComErro.clear();

    tabelas.salespeople = [vendedor];
    tabelas.sales = [
      {
        id: 'v1',
        salesperson_id: 'sp1',
        amount: 10000,
        status: 'won',
        created_at: '2026-02-01T00:00:00Z',
      },
    ];
    tabelas.activities = [];
    tabelas.app_config = [];
  });

  it('usa a taxa da regra vigente, nao a digitada no cadastro', async () => {
    rpcs.fn_commission_rates_for_salespeople = [
      { salesperson_id: 'sp1', rule_id: 'r1', percentage: 5 },
    ];

    const { result } = renderHook(() => useROIDashboard(3), { wrapper });
    await waitFor(() => expect(result.current.roiData.length).toBe(1));

    expect(rpcChamadas).toContainEqual({
      fn: 'fn_commission_rates_for_salespeople',
      args: { p_ids: ['sp1'] },
    });
    // 10.000 x 5% = 500 (a taxa do cadastro, 10%, daria 1.000).
    const [vendedorNoRoi] = result.current.roiData;
    expect(vendedorNoRoi?.commissionPaid).toBe(500);
    expect(vendedorNoRoi?.commission_rate).toBe(5);
    expect(vendedorNoRoi?.commissionRateSource).toBe('regra');
    expect(result.current.comissao).toMatchObject({
      semRegra: 0,
      total: 1,
      falhou: false,
    });
  });

  it('vendedor sem regra ativa nao vira comissao 0%: entra com o padrao de 4% e a tela avisa', async () => {
    // LEFT JOIN LATERAL da RPC devolve percentage nulo para quem nao casa.
    rpcs.fn_commission_rates_for_salespeople = [
      { salesperson_id: 'sp1', rule_id: null, percentage: null },
    ];

    const { result } = renderHook(() => useROIDashboard(3), { wrapper });
    await waitFor(() => expect(result.current.roiData.length).toBe(1));

    const [vendedorNoRoi] = result.current.roiData;
    expect(vendedorNoRoi?.commissionPaid).toBe(400);
    expect(vendedorNoRoi?.commissionRateSource).toBe('padrao');
    expect(result.current.comissao).toMatchObject({ semRegra: 1, total: 1 });
  });

  it('falha ao ler a regra nao derruba a tela, mas marca que entrou o padrao de 4%', async () => {
    rpcComErro.add('fn_commission_rates_for_salespeople');

    const { result } = renderHook(() => useROIDashboard(3), { wrapper });
    await waitFor(() => expect(result.current.comissao.falhou).toBe(true));

    expect(result.current.isError).toBe(false);
    const [vendedorNoRoi] = result.current.roiData;
    expect(vendedorNoRoi?.commissionPaid).toBe(400);
    expect(vendedorNoRoi?.commissionRateSource).toBe('padrao');
  });
});
