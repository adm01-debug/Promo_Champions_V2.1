import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

// Um negócio de cada: os três ganhos têm de contar como qualificados.
const vendas = ['completed', 'won', 'closed', 'lead'].map(status => ({
  id: status,
  status,
  amount: 100,
  source: 'inbound',
  client_name: status,
  category: 'brinde',
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-02T00:00:00Z',
}));

const tabelas: Record<string, unknown[]> = {
  sales: vendas,
  salespeople: [{ id: 'sdr1' }],
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const resposta = Promise.resolve({ data: tabelas[tabela] ?? [], error: null });
      const cadeia: Record<string, unknown> = {
        then: (ok: never, falha: never) => resposta.then(ok, falha),
      };
      for (const metodo of ['select', 'eq', 'is', 'in', 'gte', 'lte', 'limit']) {
        cadeia[metodo] = () => cadeia;
      }
      return cadeia;
    },
  },
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: { id: 'sdr1' } }),
}));

const { useSDRMetrics } = await import('./useSDRMetrics');
const { useCompetencyData } = await import('./useCompetencyData');
const { transformBISDRData } = await import('./bi/useBISDRTransformers');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

describe('vendas ganhas contam na qualificação', () => {
  it('useSDRMetrics', async () => {
    const { result } = renderHook(() => useSDRMetrics(), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data!.current.qualifiedLeads).toBe(3);
  });

  it('useCompetencyData: qualificação e negociação', async () => {
    const { result } = renderHook(() => useCompetencyData(), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());
    const notas = Object.fromEntries(result.current.data!.map(c => [c.area, c.value]));
    expect(notas['Qualificação']).toBe(90); // 3/4 * 120
    expect(notas['Negociação']).toBe(98); // 3/4 * 130
  });

  it('transformBISDRData: qualificados e etapa Proposta do funil', () => {
    const dados = transformBISDRData({
      currentSales: vendas,
      previousSales: [],
      lastYearSales: [],
      activities: [],
      previousActivities: [],
      lastYearActivities: [],
      activityGoals: null,
      allSDRs: [],
      recentActivitiesData: [],
      daysInPeriod: 30,
      targetSalespersonId: 'sdr1',
      sdrSalesCounts: {},
    });
    expect(dados.qualifiedLeads).toBe(3);
    expect(dados.conversionFunnel.map(e => e.count)).toEqual([4, 3, 3, 3]);
  });
});
