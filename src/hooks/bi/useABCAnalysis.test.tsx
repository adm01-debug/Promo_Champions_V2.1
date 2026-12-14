import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Linhas de public.bi_abc_vendas: { eixo, rotulo, receita }.
let agregadoRows: Array<{
  eixo: 'produto' | 'cliente';
  rotulo: string;
  receita: number;
}> = [];
// Linhas de public.bi_abc_janelas: { janela, rotulo, receita, ancora }.
let janelaRows: Array<{
  janela: 'recente' | 'anterior';
  rotulo: string;
  receita: number;
  ancora: string | null;
}> = [];
let clientRows: Array<{ id: string; name: string }> = [];

// A agregacao passou a vir do banco (etapa 164): o mock despacha por tabela,
// porque antes ele devolvia as vendas para qualquer `from()` e a consulta a
// `clients` recebia vendas.
vi.mock('@/integrations/supabase/client', () => {
  const makeQuery = (rows: () => unknown[]) => {
    const query = {
      select: () => query,
      then: (resolve: (value: { data: unknown[]; error: null }) => unknown) =>
        Promise.resolve({ data: rows(), error: null }).then(resolve),
    };
    return query;
  };
  return {
    supabase: {
      from: (table: string) => {
        if (table === 'bi_abc_vendas') return makeQuery(() => agregadoRows);
        if (table === 'bi_abc_janelas') return makeQuery(() => janelaRows);
        return makeQuery(() => clientRows);
      },
    },
  };
});

const { useABCAnalysis, CONCENTRATION_WARNING_THRESHOLD_PCT } =
  await import('./useABCAnalysis');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

/** Soma uma linha por cliente, como a view faz. */
const clientes = (...linhas: Array<[string, number]>) =>
  linhas.map(([rotulo, receita]) => ({ eixo: 'cliente' as const, rotulo, receita }));

describe('useABCAnalysis', () => {
  beforeEach(() => {
    agregadoRows = [];
    janelaRows = [];
    clientRows = [];
  });

  it('calcula a concentração dos maiores clientes a partir da agregação do banco', async () => {
    agregadoRows = [
      { eixo: 'produto', rotulo: 'Caneca', receita: 500 },
      { eixo: 'produto', rotulo: 'Caneta', receita: 400 },
      ...clientes(['c1', 500], ['c2', 300], ['c3', 100], ['c4', 100]),
    ];

    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.totalRevenue).toBe(1000);
    expect(result.current.data?.neuralInsights).toEqual([
      {
        title: 'Concentração de Receita',
        description: 'Seus 3 principais clientes geram 90.0% da receita.',
        type: 'warning',
      },
    ]);
  });

  it('não devolve insights, movimentações nem automações fictícias', async () => {
    agregadoRows = clientes(['c1', 200]);

    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const keys = Object.keys(result.current.data ?? {});
    expect(keys).not.toContain('matrixShifts');
    expect(keys).not.toContain('automations');
    expect(result.current.data?.neuralInsights.map(i => i.description)).toEqual([
      'Seu principal cliente gera 100.0% da receita.',
    ]);
  });

  it('concentração até o limiar documentado é informativa, não alerta', async () => {
    agregadoRows = clientes(
      ...Array.from({ length: 10 }, (_, i) => [`c${i}`, 100] as [string, number])
    );

    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(CONCENTRATION_WARNING_THRESHOLD_PCT).toBe(50);
    expect(result.current.data?.neuralInsights).toEqual([
      {
        title: 'Concentração de Receita',
        description: 'Seus 3 principais clientes geram 30.0% da receita.',
        type: 'info',
      },
    ]);
  });

  it('exatamente no limiar de 50% ainda é info', async () => {
    // 6 clientes iguais: top 3 = 300 de 600 → 50,0% (não excede o limiar).
    agregadoRows = clientes(
      ...Array.from({ length: 6 }, (_, i) => [`c${i}`, 100] as [string, number])
    );

    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.neuralInsights[0]).toMatchObject({
      description: 'Seus 3 principais clientes geram 50.0% da receita.',
      type: 'info',
    });
  });

  it('clientes distintos com o mesmo nome não são fundidos', async () => {
    // O bug corrigido: client_name repetido colapsava clientes diferentes num
    // só grupo e inflava a concentração. A identidade vem de client_id, que é
    // a chave que a view devolve em `rotulo`.
    clientRows = [
      { id: 'c1', name: 'Cliente Demo' },
      { id: 'c2', name: 'Cliente Demo' },
    ];
    agregadoRows = clientes(['c1', 600], ['c2', 400]);

    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.clients).toHaveLength(2);
    expect(result.current.data?.clients.map(c => c.revenue)).toEqual([600, 400]);
  });

  it('mesmo cliente com nomes divergentes vira um grupo, rotulado pelo cadastro', async () => {
    clientRows = [{ id: 'c1', name: 'Nome do Cadastro' }];
    agregadoRows = clientes(['c1', 500]);

    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.clients).toHaveLength(1);
    expect(result.current.data?.clients[0]).toMatchObject({
      name: 'Nome do Cadastro',
      revenue: 500,
    });
  });

  it('venda sem client_id é rotulada pelo nome e a receita é a soma da curva', async () => {
    clientRows = [{ id: 'c1', name: 'Com Cadastro' }];
    agregadoRows = clientes(['c1', 400], ['name:Sem Cadastro', 100]);

    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.clients.map(c => c.name)).toEqual([
      'Com Cadastro',
      'Sem Cadastro',
    ]);
    expect(result.current.data?.totalRevenue).toBe(500);
  });

  it('as janelas só ganham rótulo quando as duas têm dado', async () => {
    agregadoRows = clientes(['c1', 400]);
    janelaRows = [
      { janela: 'recente', rotulo: 'c1', receita: 400, ancora: '2026-03-10T12:00:00Z' },
    ];

    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Só a recente tem dado: sem comparação, sem rótulo.
    expect(result.current.data?.clientsRecentWindow).toHaveLength(1);
    expect(result.current.data?.clientsPreviousWindow).toEqual([]);
    expect(result.current.data?.windowLabel).toBe('');
  });

  it('com as duas janelas preenchidas, o rótulo vem da âncora publicada pela view', async () => {
    agregadoRows = clientes(['c1', 400]);
    janelaRows = [
      { janela: 'recente', rotulo: 'c1', receita: 400, ancora: '2026-03-10T12:00:00Z' },
      { janela: 'anterior', rotulo: 'c1', receita: 250, ancora: '2026-03-10T12:00:00Z' },
    ];

    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const esperado = new Date(Date.parse('2026-03-10T12:00:00Z') - 1).toLocaleDateString(
      'pt-BR'
    );
    expect(result.current.data?.windowLabel).toBe(`365 dias até ${esperado}`);
    expect(result.current.data?.clientsPreviousWindow[0]?.revenue).toBe(250);
  });

  it('sem vendas, não gera nenhum insight', async () => {
    const { result } = renderHook(() => useABCAnalysis(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.clients).toEqual([]);
    expect(result.current.data?.neuralInsights).toEqual([]);
  });
});
