import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as sdrMetrics from '@/hooks/useSDRMetrics';

/** Etapa 134: fonte unica do funil, com a janela de 90 dias que o painel SDR usava. */
const chamadas: { tabela: string; coluna?: string; valor?: unknown }[] = [];

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const chain: Record<string, unknown> = {};
      const passa = () => chain;
      for (const m of ['select', 'order', 'limit', 'eq']) chain[m] = passa;
      chain.gte = (coluna: string, valor: unknown) => {
        chamadas.push({ tabela, coluna, valor });
        return chain;
      };
      chain.then = (resolve: (v: unknown) => unknown) =>
        resolve({ data: [{ status: 'lead' }, { status: 'completed' }], error: null });
      return chain;
    },
  },
}));

const { useProspectingFunnel, PROSPECTING_FUNNEL_WINDOW_DAYS } = await import(
  './useProspectingFunnel'
);

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

describe('useProspectingFunnel — fonte unica (etapa 134)', () => {
  beforeEach(() => {
    chamadas.length = 0;
  });

  it('recorta as vendas pela janela declarada', async () => {
    const { result } = renderHook(() => useProspectingFunnel(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(PROSPECTING_FUNNEL_WINDOW_DAYS).toBe(90);
    const filtro = chamadas.find(c => c.tabela === 'sales' && c.coluna === 'created_at');
    expect(filtro).toBeDefined();
    const dias =
      (Date.now() - new Date(String(filtro?.valor)).getTime()) / (24 * 60 * 60 * 1000);
    expect(Math.round(dias)).toBe(90);
  });

  it('nao existe segunda copia do gancho em useSDRMetrics', () => {
    expect('useProspectingFunnel' in sdrMetrics).toBe(false);
  });
});
