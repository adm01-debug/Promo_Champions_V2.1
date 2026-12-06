import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';

import { useConversationScoreboard } from './useConversationScoreboard';

const SUMMARY = [
  {
    user_id: 'u1',
    total_analyses: 10,
    positive_count: 6,
    negative_count: 2,
    neutral_count: 1,
    mixed_count: 1,
    avg_buying_signals: 3,
    avg_risk_signals: 1,
    avg_objections: 2,
    last_analysis_at: '2026-12-04T10:00:00.000Z',
  },
  {
    user_id: 'u2',
    total_analyses: 2,
    positive_count: 0,
    negative_count: 2,
    neutral_count: 0,
    mixed_count: 0,
    avg_buying_signals: 1,
    avg_risk_signals: 4,
    avg_objections: 5,
    last_analysis_at: null,
  },
];

vi.mock('@/integrations/supabase/client', () => {
  const builder = (table: string) => {
    const query: Record<string, unknown> = {
      select: () => query,
      eq: () => query,
      in: () => query,
      order: () => query,
      then: (resolve: (value: unknown) => unknown) => {
        if (table === 'conversation_insights_summary') {
          return Promise.resolve({ data: SUMMARY, error: null }).then(resolve);
        }
        if (table === 'salespeople') {
          return Promise.resolve({
            data: [{ auth_user_id: 'u1', name: 'Ana Vendedora' }],
            error: null,
          }).then(resolve);
        }
        return Promise.resolve({ data: [], error: null }).then(resolve);
      },
    };
    return query;
  };
  return { supabase: { from: (table: string) => builder(table) } };
});

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children
  );

describe('useConversationScoreboard', () => {
  it('calcula % positivo por analista e resolve o nome do vendedor', async () => {
    const { result } = renderHook(() => useConversationScoreboard(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const rows = result.current.data?.rows ?? [];

    const u1 = rows.find(r => r.user_id === 'u1');
    expect(u1?.user_name).toBe('Ana Vendedora');
    expect(u1?.positive_pct).toBe(60);

    const u2 = rows.find(r => r.user_id === 'u2');
    expect(u2?.user_name).toBe('Usuário sem vendedor vinculado');
    expect(u2?.positive_pct).toBe(0);
  });

  it('pondera as médias da equipe pelo volume de cada analista', async () => {
    const { result } = renderHook(() => useConversationScoreboard(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const totals = result.current.data?.totals;

    expect(totals?.analyses).toBe(12);
    // 6 positivas de 12 análises
    expect(totals?.positive_pct).toBe(50);
    // (3*10 + 1*2) / 12
    expect(totals?.avg_buying_signals).toBe(2.67);
    // (2*10 + 5*2) / 12
    expect(totals?.avg_objections).toBe(2.5);
  });
});
