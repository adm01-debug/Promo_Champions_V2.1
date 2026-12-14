import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { subDays, format, startOfWeek, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type Linha = {
  dia: string;
  semana: string;
  mes: string;
  receita: number;
  vendas: number;
};

let linhas: Linha[] = [];
const rpc = vi.fn(async (_fn: string, _args: { p_desde: string }) => ({
  data: linhas,
  error: null,
}));

// A agregacao passou a vir do banco (etapa 165): o mock so responde a RPC.
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: (fn: string, args: { p_desde: string }) => rpc(fn, args) },
}));

const { useSalesChartData } = await import('./useSalesChartData');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

const iso = (d: Date) => d.toISOString();

describe('useSalesChartData', () => {
  beforeEach(() => {
    linhas = [];
    rpc.mockClear();
  });
  afterEach(() => vi.clearAllMocks());

  it('não consulta o banco sem venda e devolve série vazia', async () => {
    const { result } = renderHook(() => useSalesChartData('30d'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(rpc).toHaveBeenCalledWith(
      'bi_vendas_por_periodo',
      expect.objectContaining({
        p_desde: expect.any(String),
      })
    );
    expect(result.current.data).toEqual([]);
  });

  it('soma por dia e preenche os 7 dias da semana com zero', async () => {
    const hoje = new Date();
    linhas = [
      {
        dia: iso(hoje),
        semana: iso(startOfWeek(hoje, { weekStartsOn: 1 })),
        mes: iso(startOfMonth(hoje)),
        receita: 300,
        vendas: 2,
      },
      {
        dia: iso(subDays(hoje, 1)),
        semana: iso(startOfWeek(hoje, { weekStartsOn: 1 })),
        mes: iso(startOfMonth(hoje)),
        receita: 200,
        vendas: 1,
      },
    ];

    const { result } = renderHook(() => useSalesChartData('7d'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const serie = result.current.data ?? [];
    expect(serie).toHaveLength(7);
    const total = serie.reduce((s, p) => s + p.value, 0);
    expect(total).toBe(500);
    const rotuloHoje = format(hoje, 'EEE', { locale: ptBR });
    expect(serie.find(p => p.name === rotuloHoje)?.value).toBe(300);
  });

  it('soma por semana já agrupada pelo banco nas 4 semanas do gráfico', async () => {
    const hoje = new Date();
    const semanaAtual = startOfWeek(hoje, { weekStartsOn: 1 });
    linhas = [
      {
        dia: iso(hoje),
        semana: iso(semanaAtual),
        mes: iso(startOfMonth(hoje)),
        receita: 100,
        vendas: 1,
      },
      {
        dia: iso(subDays(hoje, 1)),
        semana: iso(semanaAtual),
        mes: iso(startOfMonth(hoje)),
        receita: 150,
        vendas: 1,
      },
      {
        dia: iso(subDays(hoje, 7)),
        semana: iso(subDays(semanaAtual, 7)),
        mes: iso(startOfMonth(hoje)),
        receita: 400,
        vendas: 1,
      },
    ];

    const { result } = renderHook(() => useSalesChartData('30d'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const serie = result.current.data ?? [];
    expect(serie.map(p => p.name)).toEqual(['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4']);
    expect(serie.find(p => p.name === 'Sem 4')?.value).toBe(250);
    expect(serie.find(p => p.name === 'Sem 3')?.value).toBe(400);
  });

  it('soma por mês a partir do mês que o banco devolve', async () => {
    const hoje = new Date();
    linhas = [
      {
        dia: iso(hoje),
        semana: iso(startOfWeek(hoje, { weekStartsOn: 1 })),
        mes: iso(startOfMonth(hoje)),
        receita: 700,
        vendas: 3,
      },
    ];

    const { result } = renderHook(() => useSalesChartData('90d'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const rotuloMes = format(startOfMonth(hoje), 'MMM', { locale: ptBR });
    const serie = result.current.data ?? [];
    expect(serie).toHaveLength(3);
    expect(serie.find(p => p.name === rotuloMes)?.value).toBe(700);
  });
});
