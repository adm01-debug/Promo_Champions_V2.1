import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  porMaterial: {} as Record<string, Record<string, unknown>[]>,
  erro: null as Record<string, unknown> | null,
  chamadas: [] as string[],
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (_nome: string, args: { _asset_id: string }) => {
      estado.chamadas.push(args._asset_id);
      if (estado.erro) return Promise.resolve({ data: null, error: estado.erro });
      return Promise.resolve({
        data: estado.porMaterial[args._asset_id] ?? [],
        error: null,
      });
    },
  },
}));

const { useAssetsEfficiency, resumir, mensagemDeErro, LIMITE_DE_MATERIAIS } =
  await import('./useAssetsEfficiency');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

const materiais = [
  { id: 'a1', title: 'Case Acme', category: 'case' },
  { id: 'a2', title: 'Proposta padrão', category: 'proposta' },
];

describe('resumir', () => {
  it('ordena por receita e soma só o que veio do banco', () => {
    const resumo = resumir([
      {
        assetId: 'a1',
        titulo: 'A',
        categoria: 'c',
        visualizacoes: 2,
        negociosInfluenciados: 1,
        taxaDeGanhoPct: 50,
        receitaInfluenciada: 1000,
      },
      null,
      {
        assetId: 'a2',
        titulo: 'B',
        categoria: 'c',
        visualizacoes: 0,
        negociosInfluenciados: 3,
        taxaDeGanhoPct: 10,
        receitaInfluenciada: 5000,
      },
    ]);

    expect(resumo.materiais.map(m => m.assetId)).toEqual(['a2', 'a1']);
    expect(resumo.receitaInfluenciada).toBe(6000);
    expect(resumo.negociosInfluenciados).toBe(4);
    expect(resumo.materiaisComUso).toBe(1);
  });

  it('devolve zeros quando nenhuma consulta respondeu', () => {
    expect(resumir([null, null])).toEqual({
      materiais: [],
      negociosInfluenciados: 0,
      receitaInfluenciada: 0,
      materiaisComUso: 0,
    });
  });
});

describe('mensagemDeErro', () => {
  it('distingue falta de permissão de falha genérica', () => {
    expect(mensagemDeErro({ message: 'permission denied for table sales' })).toMatch(
      /não tem permissão/i
    );
    expect(mensagemDeErro({ message: 'timeout' })).toMatch(/Não foi possível calcular/);
  });
});

describe('useAssetsEfficiency', () => {
  it('converte o retorno da RPC em números reais por material', async () => {
    estado.erro = null;
    estado.chamadas = [];
    estado.porMaterial = {
      a1: [
        {
          total_views: '4',
          deals_influenced: 2,
          win_rate_influenced: '50.0',
          total_revenue_influenced: '12000.50',
        },
      ],
      a2: [
        {
          total_views: 1,
          deals_influenced: 1,
          win_rate_influenced: 100,
          total_revenue_influenced: 800,
        },
      ],
    };

    const { result } = renderHook(() => useAssetsEfficiency(materiais), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.resumo.receitaInfluenciada).toBe(12800.5);
    expect(result.current.resumo.negociosInfluenciados).toBe(3);
    expect(result.current.resumo.materiais[0]).toMatchObject({
      assetId: 'a1',
      titulo: 'Case Acme',
      visualizacoes: 4,
      taxaDeGanhoPct: 50,
    });
  });

  it('trata material sem nenhum uso como zero, não como erro', async () => {
    estado.erro = null;
    estado.porMaterial = { a1: [], a2: [] };

    const { result } = renderHook(() => useAssetsEfficiency(materiais), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.resumo.materiaisComUso).toBe(0);
    expect(result.current.resumo.receitaInfluenciada).toBe(0);
  });

  it('limita o número de chamadas de RPC', async () => {
    estado.erro = null;
    estado.porMaterial = {};
    estado.chamadas = [];
    const muitos = Array.from({ length: LIMITE_DE_MATERIAIS + 7 }, (_, i) => ({
      id: `m${i}`,
      title: `M${i}`,
      category: 'c',
    }));

    const { result } = renderHook(() => useAssetsEfficiency(muitos), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.materiaisConsultados).toBe(LIMITE_DE_MATERIAIS);
    expect(result.current.totalDeMateriais).toBe(LIMITE_DE_MATERIAIS + 7);
    expect(new Set(estado.chamadas).size).toBe(LIMITE_DE_MATERIAIS);
  });

  it('expõe o erro da RPC', async () => {
    estado.erro = { message: 'permission denied for function' };
    const { result } = renderHook(() => useAssetsEfficiency(materiais), { wrapper });
    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect(mensagemDeErro(result.current.error)).toMatch(/não tem permissão/i);
    estado.erro = null;
  });
});
