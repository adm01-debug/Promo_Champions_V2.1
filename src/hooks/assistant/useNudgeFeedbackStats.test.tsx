import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const estado = vi.hoisted(() => ({
  nudges: { data: [] as unknown, error: null as { message: string } | null },
  filtros: [] as Array<[string, unknown]>,
}));

vi.mock('@/integrations/supabase/client', () => {
  const from = () => {
    const chain: Record<string, unknown> = {};
    const resolver = () => Promise.resolve(estado.nudges);
    Object.assign(chain, {
      select: () => chain,
      eq: (coluna: string, valor: unknown) => {
        estado.filtros.push([coluna, valor]);
        return chain;
      },
      gte: (coluna: string, valor: unknown) => {
        estado.filtros.push([coluna, valor]);
        return chain;
      },
      order: () => chain,
      limit: () => resolver(),
      then: (onFulfilled: (v: unknown) => unknown) => resolver().then(onFulfilled),
    });
    return chain;
  };
  return { supabase: { from } };
});

const { aggregateNudgeFeedback, useNudgeFeedbackStats } =
  await import('./useNudgeFeedbackStats');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('aggregateNudgeFeedback', () => {
  it('conta aceitos, descartados e pendentes e calcula a taxa sobre os respondidos', () => {
    const stats = aggregateNudgeFeedback([
      { feedback: 'accepted', created_at: '2026-12-01T10:00:00.000Z' },
      { feedback: 'accepted', created_at: '2026-12-05T10:00:00.000Z' },
      { feedback: 'dismissed', created_at: '2026-12-03T10:00:00.000Z' },
      { feedback: 'pending', created_at: '2026-12-04T10:00:00.000Z' },
    ]);

    expect(stats.total).toBe(4);
    expect(stats.accepted).toBe(2);
    expect(stats.dismissed).toBe(1);
    expect(stats.pending).toBe(1);
    expect(stats.answered).toBe(3);
    // 2 de 3 respondidos = 67%; pendente nao entra na base.
    expect(stats.acceptanceRate).toBe(67);
    expect(stats.lastNudgeAt).toBe('2026-12-05T10:00:00.000Z');
  });

  it('nao divide por zero quando nenhum nudge foi respondido', () => {
    const stats = aggregateNudgeFeedback([
      { feedback: 'pending', created_at: '2026-12-01T10:00:00.000Z' },
    ]);

    expect(stats.answered).toBe(0);
    expect(stats.acceptanceRate).toBeNull();
  });

  it('sem nudges devolve contadores zerados em vez de erro', () => {
    const stats = aggregateNudgeFeedback([]);

    expect(stats).toMatchObject({ total: 0, answered: 0, acceptanceRate: null });
    expect(stats.lastNudgeAt).toBeNull();
  });
});

describe('useNudgeFeedbackStats', () => {
  beforeEach(() => {
    estado.nudges = { data: [], error: null };
    estado.filtros = [];
  });

  it('agrega o feedback gravado do vendedor filtrando pelo proprio id', async () => {
    estado.nudges = {
      data: [
        { feedback: 'accepted', created_at: '2026-12-10T10:00:00.000Z' },
        { feedback: 'dismissed', created_at: '2026-12-11T10:00:00.000Z' },
      ],
      error: null,
    };

    const { result } = renderHook(() => useNudgeFeedbackStats('sp1'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.accepted).toBe(1);
    expect(result.current.data?.dismissed).toBe(1);
    expect(result.current.data?.acceptanceRate).toBe(50);
    expect(estado.filtros).toContainEqual(['salesperson_id', 'sp1']);
  });

  it('propaga falha de leitura em vez de exibir zero nudge', async () => {
    estado.nudges = { data: null, error: { message: 'timeout' } };

    const { result } = renderHook(() => useNudgeFeedbackStats('sp1'), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('nao consulta enquanto o vendedor nao esta resolvido', () => {
    const { result } = renderHook(() => useNudgeFeedbackStats(null), { wrapper });

    expect(result.current.fetchStatus).toBe('idle');
    expect(estado.filtros).toHaveLength(0);
  });
});
