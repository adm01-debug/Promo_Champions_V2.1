import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('sonner', () => ({ toast }));
vi.mock('@/integrations/supabase/client', () => {
  const q: Record<string, unknown> = {};
  const chain = () => q;
  Object.assign(q, {
    select: chain,
    eq: chain,
    order: chain,
    limit: chain,
    then: (resolve: (v: unknown) => unknown) =>
      Promise.resolve({ data: [], error: null }).then(resolve),
  });
  return { supabase: { from: () => q, functions: { invoke } } };
});

import { useWebhookDeadLetters } from './useWebhookDeadLetters';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

const gerarIds = (n: number) => Array.from({ length: n }, (_, i) => `id-${i}`);

describe('useWebhookDeadLetters.replay', () => {
  beforeEach(() => {
    invoke.mockReset();
    toast.success.mockReset();
    toast.error.mockReset();
  });

  it('até 50 ids usa a função de replay direta', async () => {
    invoke.mockResolvedValue({
      data: {
        requestId: 'r1',
        results: [{ id: 'id-0', succeeded: true, status: 200, error: null }],
      },
      error: null,
    });
    const { result } = renderHook(() => useWebhookDeadLetters('pending'), { wrapper });
    act(() => result.current.replay(gerarIds(3)));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke.mock.calls[0]![0]).toBe('winloss-webhook-replay');
  });

  it('acima de 50 ids delega ao replay em lote no servidor e soma sucessos e falhas', async () => {
    const ids = gerarIds(60);
    invoke.mockResolvedValue({
      data: {
        requestId: 'rb',
        chunk_size: 25,
        aborted: false,
        abort_reason: null,
        batches: [
          {
            index: 0,
            size: 25,
            invoked: true,
            error: null,
            results: ids
              .slice(0, 25)
              .map(id => ({ id, succeeded: true, status: 200, error: null })),
          },
          {
            index: 1,
            size: 25,
            invoked: true,
            error: null,
            results: ids
              .slice(25, 50)
              .map(id => ({ id, succeeded: true, status: 200, error: null })),
          },
          { index: 2, size: 10, invoked: false, error: 'indisponível', results: [] },
        ],
      },
      error: null,
    });
    const { result } = renderHook(() => useWebhookDeadLetters('pending'), { wrapper });
    act(() => result.current.replay(ids));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke.mock.calls[0]![0]).toBe('winloss-webhook-replay-batch');
    expect(invoke.mock.calls[0]![1]).toEqual({ body: { dead_letter_ids: ids } });
    expect(toast.success.mock.calls[0]![0]).toBe(
      'Reprocessamento concluído: 50 sucesso · 10 falhas'
    );
  });

  it('erro da função em lote vira toast de erro', async () => {
    invoke.mockResolvedValue({ data: null, error: new Error('falhou') });
    const { result } = renderHook(() => useWebhookDeadLetters('pending'), { wrapper });
    act(() => result.current.replay(gerarIds(60)));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('falhou'));
  });
});
