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

const { useProspectingFunnel } = await import(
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

  it('nao recorta o funil por janela movel', async () => {
    const { result } = renderHook(() => useProspectingFunnel(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Etapa 134: o funil e a foto do pipeline agora. A janela movel de 90 dias
    // cortava negociacao de ciclo longo e fazia "Fechados" desaparecer da tela.
    expect(chamadas.filter(c => c.tabela === 'sales' && c.coluna === 'created_at')).toHaveLength(
      0
    );
    const etapas = result.current.data?.map(etapa => etapa.stage);
    expect(etapas).toHaveLength(5);
    expect(etapas?.[0]).toBe('Leads');
    expect(etapas?.[4]).toBe('Fechados');
  });
  it('useSDRMetrics reexporta o gancho unico em vez de manter copia propria', () => {
    expect(sdrMetrics.useProspectingFunnel).toBe(useProspectingFunnel);
  });
});
