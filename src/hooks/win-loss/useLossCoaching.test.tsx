import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';

import { useGenerateLossCoaching, useLostAnalyses } from './useLossCoaching';

const ANALYSES = [
  {
    id: 'a1',
    sale_id: 's1',
    analyzed_at: '2026-12-01T10:00:00.000Z',
    primary_reason: 'Preço acima do concorrente',
    competitor: 'Rival SA',
    lost_stage: 'negotiation',
    amount: 48000,
  },
  {
    id: 'a2',
    sale_id: 's2',
    analyzed_at: '2026-11-20T10:00:00.000Z',
    primary_reason: null,
    competitor: null,
    lost_stage: null,
    amount: 12000,
  },
];

const SALES = [
  { id: 's1', client_name: 'Cliente A', product_name: 'Caneca', salesperson_id: 'v1' },
  { id: 's2', client_name: 'Cliente B', product_name: 'Camiseta', salesperson_id: null },
];

const invoke = vi.fn();

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

vi.mock('@/integrations/supabase/client', () => {
  const builder = (table: string) => {
    const result = () => {
      if (table === 'win_loss_analyses') return { data: ANALYSES, error: null };
      if (table === 'sales') return { data: SALES, error: null };
      if (table === 'salespeople_public')
        return { data: [{ id: 'v1', name: 'Ana Vendedora' }], error: null };
      return { data: [], error: null };
    };
    const query: Record<string, unknown> = {
      select: () => query,
      eq: () => query,
      in: () => query,
      order: () => query,
      limit: () => query,
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve(result()).then(resolve),
    };
    return query;
  };

  return {
    supabase: {
      from: (table: string) => builder(table),
      functions: { invoke: (...args: unknown[]) => invoke(...args) },
    },
  };
});

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children
  );

describe('useLostAnalyses', () => {
  it('resolve vendedor da perda pelo sale_id', async () => {
    const { result } = renderHook(() => useLostAnalyses(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const rows = result.current.data ?? [];

    const a1 = rows.find(r => r.id === 'a1');
    expect(a1?.salesperson_id).toBe('v1');
    expect(a1?.salesperson_name).toBe('Ana Vendedora');
    expect(a1?.client_name).toBe('Cliente A');
    expect(a1?.amount).toBe(48000);
  });

  it('marca perda sem vendedor sem quebrar a lista', async () => {
    const { result } = renderHook(() => useLostAnalyses(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const a2 = (result.current.data ?? []).find(r => r.id === 'a2');

    expect(a2?.salesperson_id).toBeNull();
    expect(a2?.salesperson_name).toBe('Sem vendedor');
  });
});

describe('useGenerateLossCoaching', () => {
  it('desembrulha o envelope de sucesso da edge function', async () => {
    invoke.mockResolvedValueOnce({
      data: {
        ok: true,
        data: {
          lessons: ['Qualificar orçamento antes da proposta'],
          count: 1,
          saved: true,
          session_id: 'cs1',
          save_error: null,
        },
        request_id: 'r1',
      },
      error: null,
    });

    const { result } = renderHook(() => useGenerateLossCoaching(), { wrapper });
    const payload = await result.current.mutateAsync({
      analysisId: 'a1',
      salespersonId: 'v1',
    });

    expect(payload.count).toBe(1);
    expect(payload.saved).toBe(true);
    expect(payload.session_id).toBe('cs1');
  });

  it('propaga a mensagem do envelope de erro', async () => {
    invoke.mockResolvedValueOnce({
      data: null,
      error: {
        message: 'Edge Function returned a non-2xx status code',
        context: {
          json: () =>
            Promise.resolve({
              ok: false,
              error: { code: 'FORBIDDEN', message: 'Apenas admin ou gestor' },
            }),
        },
      },
    });

    const { result } = renderHook(() => useGenerateLossCoaching(), { wrapper });

    await expect(
      result.current.mutateAsync({ analysisId: 'a1', salespersonId: 'v1' })
    ).rejects.toThrow('Apenas admin ou gestor');
  });
});
