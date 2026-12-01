import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DashboardThemeProvider } from '@/contexts/DashboardThemeContext';

const kpi = vi.hoisted(() => ({
  resultado: {
    data: undefined as unknown,
    isLoading: false,
    isError: false,
    error: null as unknown,
    fetchStatus: 'idle' as string,
    refetch: vi.fn(),
  },
}));

vi.mock('@/hooks/dashboard/useDashboardKPIsPeriod', async importOriginal => {
  const real =
    await importOriginal<typeof import('@/hooks/dashboard/useDashboardKPIsPeriod')>();
  return { ...real, useDashboardKPIsPeriod: () => kpi.resultado };
});
vi.mock('@/hooks/dashboard/useDashboardRedirect', () => ({
  useDashboardRedirect: () => undefined,
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: { id: 'v1', role: 'admin' } }),
}));
vi.mock('@/hooks/dashboard/useGoalsDashboard', () => ({
  useGoalsDashboard: () => ({ data: undefined }),
}));
vi.mock('@/hooks/sales/useSalesChartData', () => ({
  useSalesChartData: () => ({ data: undefined }),
}));
vi.mock('@/hooks/dashboard/useDashboardPriorities', () => ({
  useDashboardPriorities: () => ({ data: [], isLoading: false }),
}));
vi.mock('@/hooks/sales/useSalesRealtime', () => ({ useSalesRealtime: () => undefined }));

// Hooks filhos ainda tocam o cliente; sem este stub o teste polui a saida com
// "supabase.rpc is not a function" e um erro real passaria batido no meio.
vi.mock('@/integrations/supabase/client', () => {
  const cadeia: Record<string, unknown> = {};
  const self = () => cadeia;
  Object.assign(cadeia, {
    select: self,
    eq: self,
    is: self,
    gte: self,
    lte: self,
    order: self,
    limit: self,
    range: self,
    in: self,
    not: self,
    single: () => Promise.resolve({ data: null, error: null }),
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
    then: (r: (v: unknown) => unknown) =>
      Promise.resolve({ data: [], error: null }).then(r),
  });
  return {
    supabase: {
      from: () => cadeia,
      rpc: () => Promise.resolve({ data: null, error: null }),
      channel: () => ({ on: () => ({ subscribe: () => ({}) }), subscribe: () => ({}) }),
      removeChannel: () => undefined,
      auth: { getUser: () => Promise.resolve({ data: { user: null }, error: null }) },
    },
  };
});

// Painel de debug só de dev: faz update de estado assíncrono e o setup do
// repo reprova teste com saída inesperada no console. Não é o que está sob
// teste aqui.
vi.mock('@/components/dashboard/DevKpiDebugPanel', () => ({
  DevKpiDebugPanel: () => null,
}));

const Index = (await import('./Index')).default;

function envolver(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={client}>
      <DashboardThemeProvider>
        <MemoryRouter initialEntries={['/dashboard/visao-geral']}>
          {children}
        </MemoryRouter>
      </DashboardThemeProvider>
    </QueryClientProvider>
  );
}

describe('Index — falha de leitura não vira tela de boas-vindas', () => {
  it('consulta de KPI com erro mostra falha, não onboarding', () => {
    kpi.resultado = {
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('permission denied for table sales'),
      fetchStatus: 'idle',
      refetch: vi.fn(),
    };

    render(envolver(<Index />));

    expect(screen.getByText(/não conseguimos carregar seus indicadores/i)).toBeTruthy();
    expect(screen.queryByText(/registre seu primeiro faturamento/i)).toBeNull();
  });

  it('offline (retry pausado) também mostra falha, não onboarding', () => {
    kpi.resultado = {
      data: undefined,
      isLoading: false,
      isError: false,
      error: null,
      fetchStatus: 'paused',
      refetch: vi.fn(),
    };

    render(envolver(<Index />));

    expect(screen.getByText(/não conseguimos carregar seus indicadores/i)).toBeTruthy();
  });
});
