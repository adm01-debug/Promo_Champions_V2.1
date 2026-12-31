import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const queriedTables: string[] = [];

/**
 * Controla a resposta da edge function lead-scoring no mock. `recusar` simula a
 * recusa de papel (requireAdmin -> catch generico -> HTTP 500
 * `admin_role_required`), que e o que um vendedor sem papel admin recebe.
 */
const edgeFunction = { recusar: false };

vi.mock('@/lib/supabase/chunkedIn', () => ({
  chunkedIn: async () => [],
}));

const historico = vi.hoisted(() => ({
  linhas: [
    { sale_id: 'deal-1', score: 40, recorded_at: '2026-01-01T00:00:00.000Z' },
    { sale_id: 'deal-1', score: 70, recorded_at: '2026-01-02T00:00:00.000Z' },
  ] as Array<{ sale_id: string; score: number; recorded_at: string }>,
}));

vi.mock('@/integrations/supabase/client', () => {
  const historyRows = historico.linhas;
  const clientRows = [
    { id: 'c1', name: 'Cliente A', email: 'a@b.c', company: 'A', total_value: 1000 },
  ];
  const saleRows = [
    {
      id: 'deal-1',
      client_name: 'Cliente A',
      amount: 1000,
      status: 'won',
      created_at: '2026-01-01T00:00:00.000Z',
    },
  ];

  const rowsFor = (table: string) => {
    if (table === 'lead_score_history') return historyRows;
    if (table === 'clients') return clientRows;
    if (table === 'sales') return saleRows;
    return [];
  };

  const builder = (rows: unknown[]) => {
    // fetchAllRows pede pagina por pagina com .range(from, to): o recorte tem
    // que ser respeitado, senao a leitura nunca termina.
    // Sem .range() o PostgREST corta a resposta em 1000 linhas e nao avisa.
    let corte = { from: 0, to: Math.min(rows.length, 1000) - 1 };
    const query = {
      select: () => query,
      order: () => query,
      eq: () => query,
      range: (from: number, to: number) => {
        corte = { from, to };
        return query;
      },
      then: (resolve: (value: { data: unknown[]; error: null }) => unknown) =>
        Promise.resolve({ data: rows.slice(corte.from, corte.to + 1), error: null }).then(
          resolve
        ),
    };
    return query;
  };

  return {
    supabase: {
      from: (table: string) => {
        queriedTables.push(table);
        return builder(rowsFor(table));
      },
      functions: {
        invoke: async () =>
          edgeFunction.recusar
            ? {
                data: null,
                error: {
                  name: 'FunctionsHttpError',
                  message: 'Edge Function returned a non-2xx status code',
                  status: 500,
                },
              }
            : {
                data: {
                  scores: {
                    'deal-1': {
                      score: 85,
                      factors: {
                        dealValue: 1,
                        stageProgress: 1,
                        timeInPipeline: 1,
                        category: 1,
                        recentActivity: 1,
                      },
                      labels: {},
                    },
                  },
                },
                error: null,
              },
      },
    },
  };
});

const { useLeadScoring } = await import('./useLeadScoring');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

describe('useLeadScoring', () => {
  beforeEach(() => {
    queriedTables.length = 0;
    edgeFunction.recusar = false;
  });

  it('le a serie historica da tabela alimentada pelo servidor e monta a tendencia', async () => {
    const { result } = renderHook(() => useLeadScoring(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(queriedTables).toContain('lead_score_history');
    expect(queriedTables).not.toContain('lead_score_trends');

    const lead = result.current.data?.[0];
    expect(lead?.bestDealId).toBe('deal-1');
    expect(lead?.trend).toEqual([40, 70]);
    expect(lead?.scoreSource).toBe('server');
  });

  it('atravessa o teto de 1000 linhas para nao perder a tendencia do lead', async () => {
    // 1500 pontos de outro lead antes do deal-1: uma consulta unica cortaria em
    // 1000 e a serie do deal-1 (que vem depois) sumiria da tela.
    const guardado = [...historico.linhas];
    historico.linhas.length = 0;
    for (let i = 0; i < 1500; i++) {
      historico.linhas.push({
        sale_id: `outro-${i}`,
        score: 10,
        recorded_at: '2025-01-01T00:00:00.000Z',
      });
    }
    for (let i = 0; i < 5; i++) {
      historico.linhas.push({
        sale_id: 'deal-1',
        score: 40 + i * 10,
        recorded_at: `2026-02-0${i + 1}T00:00:00.000Z`,
      });
    }

    try {
      const { result } = renderHook(() => useLeadScoring(), { wrapper });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      const lead = result.current.data?.[0];
      expect(lead?.bestDealId).toBe('deal-1');
      expect(lead?.trend).toEqual([40, 50, 60, 70, 80]);
    } finally {
      historico.linhas.length = 0;
      historico.linhas.push(...guardado);
    }
  });

  it('marca o lead como local-fallback quando a edge function recusa o vendedor', async () => {
    edgeFunction.recusar = true;
    const erroNoConsole = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useLeadScoring(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const lead = result.current.data?.[0];
    // O cliente tem negocio (deal-1) para o servidor pontuar: cair no score
    // local aqui e degradacao, e a UI precisa saber disso para avisar.
    expect(lead?.scoreSource).toBe('local-fallback');
    expect(lead?.score).toBe(35);
    expect(erroNoConsole).toHaveBeenCalled();

    erroNoConsole.mockRestore();
  });
});
