import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mocks = vi.hoisted(() => ({
  order: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          gte: () => ({ order: mocks.order }),
        }),
      }),
    }),
  },
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('resumirTendencia', () => {
  it('devolve estável e nulos quando não há pontos', async () => {
    const { resumirTendencia } = await import('./useEmailEngagementScore');
    expect(resumirTendencia([])).toEqual({
      pontos: [],
      primeiro: null,
      ultimo: null,
      variacao: 0,
      direcao: 'estavel',
    });
  });

  it('marca subiu quando o último score é maior que o primeiro', async () => {
    const { resumirTendencia } = await import('./useEmailEngagementScore');
    const r = resumirTendencia([
      { captured_at: '2026-11-01T00:00:00Z', score: 30, tier: 'cold' },
      { captured_at: '2026-11-20T00:00:00Z', score: 72, tier: 'hot' },
    ]);
    expect(r.direcao).toBe('subiu');
    expect(r.variacao).toBe(42);
    expect(r.primeiro).toBe(30);
    expect(r.ultimo).toBe(72);
  });

  it('marca caiu quando o engajamento regride', async () => {
    const { resumirTendencia } = await import('./useEmailEngagementScore');
    const r = resumirTendencia([
      { captured_at: '2026-11-01T00:00:00Z', score: 80, tier: 'champion' },
      { captured_at: '2026-11-25T00:00:00Z', score: 41, tier: 'warm' },
    ]);
    expect(r.direcao).toBe('caiu');
    expect(r.variacao).toBe(-39);
  });
});

describe('useEmailEngagementScoreHistory', () => {
  beforeEach(() => {
    mocks.order.mockReset();
  });

  it('não consulta nada sem negócio escolhido', async () => {
    const { useEmailEngagementScoreHistory } = await import('./useEmailEngagementScore');
    const { result } = renderHook(() => useEmailEngagementScoreHistory(undefined), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(mocks.order).not.toHaveBeenCalled();
  });

  it('converte as linhas do banco em tendência ordenada', async () => {
    mocks.order.mockResolvedValue({
      data: [
        { captured_at: '2026-11-02T00:00:00Z', score: 25, tier: 'cold' },
        { captured_at: '2026-11-28T00:00:00Z', score: 61, tier: 'hot' },
      ],
      error: null,
    });
    const { useEmailEngagementScoreHistory } = await import('./useEmailEngagementScore');
    const { result } = renderHook(() => useEmailEngagementScoreHistory('negocio-1', 30), {
      wrapper,
    });
    await waitFor(() => expect(result.current.data).toBeTruthy());
    expect(result.current.data?.pontos).toHaveLength(2);
    expect(result.current.data?.direcao).toBe('subiu');
  });

  it('propaga erro do banco', async () => {
    mocks.order.mockResolvedValue({
      data: null,
      error: { message: 'permission denied for table email_engagement_score_history' },
    });
    const { useEmailEngagementScoreHistory } = await import('./useEmailEngagementScore');
    const { result } = renderHook(() => useEmailEngagementScoreHistory('negocio-2'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
