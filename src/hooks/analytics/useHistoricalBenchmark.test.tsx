import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { endOfDay, startOfDay } from 'date-fns';
import { describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  falhar: false,
  argsRecebidos: null as Record<string, unknown> | null,
}));

const respostaRpc = {
  current: { revenue: '15000.50', deals: 6 },
  previous: { revenue: 10000, deals: 4 },
  growth: { revenue_pct: '50.01', deals_pct: 50 },
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (_nome: string, args: Record<string, unknown>) => {
      estado.argsRecebidos = args;
      if (estado.falhar) {
        return Promise.resolve({ data: null, error: { message: 'permission denied' } });
      }
      return Promise.resolve({ data: respostaRpc, error: null });
    },
  },
}));

const { useHistoricalBenchmark, interpretarComparativo, mensagemDeErro } =
  await import('./useHistoricalBenchmark');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

const inicio = new Date('2026-11-01T00:00:00.000Z');
const fim = new Date('2026-11-30T23:59:59.000Z');

describe('useHistoricalBenchmark', () => {
  it('converte o jsonb da RPC em receita, negócios e variação', async () => {
    estado.falhar = false;
    const { result } = renderHook(() => useHistoricalBenchmark(inicio, fim), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual({
      receitaAtual: 15000.5,
      receitaAnterior: 10000,
      negociosAtual: 6,
      negociosAnterior: 4,
      variacaoReceitaPct: 50.01,
      variacaoNegociosPct: 50,
    });
    expect(estado.argsRecebidos).toEqual({
      p_salesperson_id: null,
      p_start_date: startOfDay(inicio).toISOString(),
      p_end_date: endOfDay(fim).toISOString(),
    });
  });

  it('não consulta enquanto o período não estiver completo', () => {
    estado.falhar = false;
    const { result } = renderHook(() => useHistoricalBenchmark(inicio, undefined), {
      wrapper,
    });

    expect(result.current.fetchStatus).toBe('idle');
    expect(result.current.data).toBeUndefined();
  });

  it('propaga o erro de RLS para a mensagem de permissão', async () => {
    estado.falhar = true;
    const { result } = renderHook(() => useHistoricalBenchmark(inicio, fim), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(mensagemDeErro(result.current.error)).toBe(
      'Você não tem permissão para ver o comparativo deste período.'
    );
  });
});

describe('interpretarComparativo', () => {
  it('devolve null quando a RPC não retorna objeto', () => {
    expect(interpretarComparativo(null)).toBeNull();
    expect(interpretarComparativo('erro')).toBeNull();
  });

  it('zera campos ausentes em vez de produzir NaN', () => {
    expect(interpretarComparativo({ current: { revenue: 100 } })).toEqual({
      receitaAtual: 100,
      receitaAnterior: 0,
      negociosAtual: 0,
      negociosAnterior: 0,
      variacaoReceitaPct: null,
      variacaoNegociosPct: null,
    });
  });

  it('nao inventa crescimento quando o periodo anterior esta zerado', () => {
    // A RPC devolve growth = 100 nesse caso; a tela pintava "+100,0%" em verde.
    const dados = interpretarComparativo({
      current: { revenue: 500, deals: 2 },
      previous: { revenue: 0, deals: 0 },
      growth: { revenue_pct: 100, deals_pct: 100 },
    });

    expect(dados?.variacaoReceitaPct).toBeNull();
    expect(dados?.variacaoNegociosPct).toBeNull();
  });

  it('devolve null quando o periodo atual nao fechou nada', () => {
    // Sem isso o estado vazio do card ("Nenhum negocio fechado") era inalcancavel.
    expect(
      interpretarComparativo({
        current: { revenue: 0, deals: 0 },
        previous: { revenue: 0, deals: 0 },
        growth: { revenue_pct: 100, deals_pct: 100 },
      })
    ).toBeNull();
    expect(
      interpretarComparativo({
        current: { revenue: 0, deals: 0 },
        previous: { revenue: 1000, deals: 3 },
        growth: { revenue_pct: -100, deals_pct: -100 },
      })
    ).toBeNull();
  });

  it('calcula a variacao a partir dos numeros exibidos', () => {
    const dados = interpretarComparativo({
      current: { revenue: 1200, deals: 3 },
      previous: { revenue: 1000, deals: 4 },
      growth: { revenue_pct: 999, deals_pct: 999 },
    });

    expect(dados?.variacaoReceitaPct).toBe(20);
    expect(dados?.variacaoNegociosPct).toBe(-25);
  });
});

describe('mensagemDeErro', () => {
  it('usa mensagem genérica para falhas que não são de permissão', () => {
    expect(mensagemDeErro({ message: 'network error' })).toBe(
      'Não foi possível carregar o comparativo com o período anterior.'
    );
    expect(mensagemDeErro(undefined)).toBe(
      'Não foi possível carregar o comparativo com o período anterior.'
    );
  });
});
