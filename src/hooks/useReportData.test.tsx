import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';
import { useReportMetrics } from './useReportData';

vi.mock('@/integrations/supabase/client', () => {
  const builder = (rows: unknown[]) => {
    const query = {
      select: () => query,
      order: () => query,
      limit: () => query,
      gte: () => query,
      lte: () => query,
      then: (resolve: (value: { data: unknown[]; error: null }) => unknown) =>
        Promise.resolve({ data: rows, error: null }).then(resolve),
    };
    return query;
  };

  return {
    supabase: {
      from: (table: string) =>
        builder(
          table === 'category_metrics'
            ? [{ id: '1', date: '2026-01-01', category: 'brindes', percentage: 60 }]
            : []
        ),
    },
  };
});

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, children);

describe('useReportMetrics', () => {
  it('mostra a categoria brindes com o rótulo em português', async () => {
    const periodo = { from: new Date(2026, 0, 1), to: new Date(2026, 0, 31) };
    const { result } = renderHook(() => useReportMetrics(periodo), { wrapper });

    await waitFor(() =>
      expect(result.current.categoryData).toEqual([
        { name: 'Brindes', value: 60, color: 'hsl(45, 93%, 47%)' },
      ])
    );
  });
});
