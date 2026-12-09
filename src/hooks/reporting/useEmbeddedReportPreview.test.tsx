import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useEmbeddedReportPreview } from './useEmbeddedReportPreview';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function respostaJson(status: number, corpo: unknown) {
  return Promise.resolve(
    new Response(JSON.stringify(corpo), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  );
}

describe('useEmbeddedReportPreview — erros da edge report-embed-public', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('mostra a mensagem do envelope quando a origem não é autorizada (403)', async () => {
    vi.stubGlobal('fetch', () =>
      respostaJson(403, {
        ok: false,
        error: { code: 'FORBIDDEN', message: 'Origem não autorizada para este token' },
        request_id: 'r-1',
      })
    );

    const { result } = renderHook(() => useEmbeddedReportPreview('t'.repeat(24)), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe(
      'Origem não autorizada para este token'
    );
  });

  it('mostra a mensagem do envelope quando o limite é excedido (429)', async () => {
    vi.stubGlobal('fetch', () =>
      respostaJson(429, {
        ok: false,
        error: { code: 'RATE_LIMITED', message: 'Rate limit excedido' },
        request_id: 'r-2',
      })
    );

    const { result } = renderHook(() => useEmbeddedReportPreview('t'.repeat(24)), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe('Rate limit excedido');
  });

  it('continua aceitando erro em texto (formato antigo)', async () => {
    vi.stubGlobal('fetch', () => respostaJson(404, { error: 'Token não encontrado' }));

    const { result } = renderHook(() => useEmbeddedReportPreview('t'.repeat(24)), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe('Token não encontrado');
  });

  it('manda o token só no cabeçalho X-Embed-Token', async () => {
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) =>
      respostaJson(200, {
        ok: true,
        name: 'R',
        viz_type: 'table',
        columns: [],
        rows: [],
        generated_at: '2026-12-09T00:00:00.000Z',
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const token = 'a'.repeat(24);

    const { result } = renderHook(() => useEmbeddedReportPreview(token), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const chamada = fetchMock.mock.calls[0];
    expect(chamada?.[0]).not.toContain(token);
    expect(chamada?.[1]?.headers).toEqual({ 'X-Embed-Token': token });
  });
});
