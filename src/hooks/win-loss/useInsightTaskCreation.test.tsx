import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useInsightTaskCreation } from './useInsightTaskCreation';

const insert = vi.fn((_row: Record<string, unknown>) => Promise.resolve({ error: null }));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => ({
      insert: (row: Record<string, unknown>) => insert({ table, ...row }),
    }),
  },
}));

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children
  );

describe('useInsightTaskCreation', () => {
  beforeEach(() => {
    insert.mockClear();
  });

  it('grava a prioridade escolhida no modal, não a derivada da severidade', async () => {
    const { result } = renderHook(() => useInsightTaskCreation(), { wrapper });

    await result.current.mutateAsync({
      insightId: 'i1',
      title: 'Retomar conta perdida',
      severity: 'info',
      priority: 'high',
    });

    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ table: 'tasks', priority: 'high' })
    );
  });

  it('cai na derivação pela severidade quando o chamador não envia prioridade', async () => {
    const { result } = renderHook(() => useInsightTaskCreation(), { wrapper });

    await result.current.mutateAsync({
      insightId: 'i2',
      title: 'Risco de churn',
      severity: 'risk',
    });

    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ table: 'tasks', priority: 'high' })
    );
  });
});
