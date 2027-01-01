import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { useDashboardKPIsPeriod } from './useDashboardKPIsPeriod';
import { supabase } from '@/integrations/supabase/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

// Mock Supabase
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      range: vi.fn().mockReturnThis(),
    })),
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockReturnThis(),
    })),
    removeChannel: vi.fn(),
  },
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useDashboardKPIsPeriod', () => {
  // Relógio fixo: sem ele o teste quebra na virada do mês/ano, porque a venda é criada
  // em "agora" e o filtro de current_month usa o mês real (o executor roda em UTC).
  const AGORA = new Date('2026-07-15T12:00:00.000Z');

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date'] });
    vi.setSystemTime(AGORA);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deve buscar KPIs corretamente', async () => {
    const mockSales: Record<string, unknown>[] = [
      { amount: 1000, status: 'completed', created_at: AGORA.toISOString() },
    ];
    const mockTasks: Record<string, unknown>[] = [];
    const mockMetrics: Record<string, unknown>[] = [];

    type QueryResult = { data: Record<string, unknown>[]; error: null };

    // eslint-disable-next-line no-restricted-syntax
    (supabase.from as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (table: string) => ({
        select: vi.fn().mockReturnThis(),
        gte: vi.fn().mockReturnThis(),
        lte: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        // tasks agora pagina com fetchAllRows; 1 pagina basta para o mock.
        range: vi.fn().mockReturnThis(),
        then: (cb: (result: QueryResult) => unknown) => {
          if (table === 'sales') return cb({ data: mockSales, error: null });
          if (table === 'tasks') return cb({ data: mockTasks, error: null });
          if (table === 'daily_metrics') return cb({ data: mockMetrics, error: null });
          return cb({ data: [], error: null });
        },
      })
    );

    const { result } = renderHook(() => useDashboardKPIsPeriod('current_month'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.current.totalRevenue).toBe(1000);
    expect(result.current.data?.current.totalSales).toBe(1);
  });
});
