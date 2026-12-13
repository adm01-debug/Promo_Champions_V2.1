import { act, render } from '@testing-library/react';
import { screen, fireEvent, waitFor } from '@testing-library/dom';
import React from 'react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import Index from './Index';
import { useAuth } from '@/contexts/AuthContext';
import {
  useDashboardKPIsPeriod,
  type KPIPeriodResult,
} from '@/hooks/dashboard/useDashboardKPIsPeriod';
import { useGoalsDashboard } from '@/hooks/dashboard/useGoalsDashboard';
import { useSalesChartData } from '@/hooks/sales/useSalesChartData';
import { BrowserRouter } from 'react-router-dom';
import {
  QueryClient,
  QueryClientProvider,
  type UseQueryResult,
} from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { DashboardThemeProvider } from '@/contexts/DashboardThemeContext';

// Permite mocks parciais de UseQueryResult nos testes.
type MockQueryOverrides<T> = Omit<Partial<UseQueryResult<T, Error>>, 'data'> & {
  data?: T | null;
};
function queryResult<T>(overrides: MockQueryOverrides<T>): UseQueryResult<T, Error> {
  return overrides as UseQueryResult<T, Error>;
}

// Mock the hooks
vi.mock('@/contexts/AuthContext');
vi.mock('@/hooks/dashboard/useDashboardKPIsPeriod');
vi.mock('@/hooks/dashboard/useGoalsDashboard');
vi.mock('@/hooks/sales/useSalesChartData');
vi.mock('@/hooks/dashboard/useDashboardPriorities', () => ({
  useDashboardPriorities: () => ({ roleHint: 'Foco em Vendas' }),
}));
vi.mock('@/hooks/sales/useSalesRealtime', () => ({
  useSalesRealtime: vi.fn(),
}));
vi.mock('@/hooks/dashboard/useDashboardRedirect', () => ({
  useDashboardRedirect: vi.fn(),
}));

// Mock lazy components
vi.mock('@/components/dashboard/modules/OverviewModule', () => ({
  OverviewModule: () => <div data-testid="overview-module">Overview Module</div>,
}));

// Stub DevKpiDebugPanel — it fires a live supabase.rpc('get_dashboard_kpis') in useEffect
// which floods the test runner with unhandled errors. The panel is dev-only tooling.
vi.mock('@/components/dashboard/DevKpiDebugPanel', () => ({
  DevKpiDebugPanel: () => null,
  default: () => null,
}));

// Mock DropdownMenu for testing
vi.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-content">{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) => <button onClick={onClick}>{children}</button>,
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const renderWithProviders = (ui: React.ReactNode) => {
  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <DashboardThemeProvider>
          <BrowserRouter>{ui}</BrowserRouter>
        </DashboardThemeProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
};

describe('Dashboard Integration Tests', () => {
  const mockSalesperson = {
    id: '123',
    name: 'John Doe',
    role: 'closer',
  };

  const mockKPIs = {
    current: {
      totalRevenue: 10000,
      totalSales: 50,
      newClients: 10,
      conversionRate: 5.5,
      firstSaleRevenue: 2000,
      recurringRevenue: 8000,
    },
    previous: {
      totalRevenue: 8000,
      totalSales: 40,
      newClients: 8,
      conversionRate: 5.0,
      firstSaleRevenue: 1500,
      recurringRevenue: 6500,
    },
    changes: {
      revenue: 25,
      sales: 25,
      clients: 25,
      conversion: 10,
      firstSaleRevenue: 33.3,
      recurringRevenue: 23.1,
    },
  };

  afterEach(async () => {
    // O `lazy()` de Index dispara import dinâmico dos módulos do dashboard.
    // Sem drenar aqui, o import que ainda está resolvendo encontra o ambiente
    // já destruído e o `test:coverage` sai 1 com
    // "Cannot load ... after the environment was torn down".
    await act(async () => {
      await vi.dynamicImportSettled();
    });
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      salesperson: mockSalesperson,
    } as ReturnType<typeof useAuth>);
    vi.mocked(useDashboardKPIsPeriod).mockReturnValue({
      data: mockKPIs,
      isLoading: false,
      isError: false,
    } as ReturnType<typeof useDashboardKPIsPeriod>);
    vi.mocked(useGoalsDashboard).mockReturnValue({
      data: { totalSales: 50, totalGoal: 100 },
      isLoading: false,
    } as ReturnType<typeof useGoalsDashboard>);
    vi.mocked(useSalesChartData).mockReturnValue(
      queryResult<{ name: string; value: number }[]>({ data: [], isLoading: false })
    );
  });

  it('recalculates KPIs when period is changed', async () => {
    renderWithProviders(<Index />);

    expect(useDashboardKPIsPeriod).toHaveBeenCalledWith('current_month', '123', 'closer');

    const weekOption = screen.getByRole('button', { name: 'Semana' });
    fireEvent.click(weekOption);

    await waitFor(() => {
      expect(useDashboardKPIsPeriod).toHaveBeenCalledWith('week', '123', 'closer');
    });
  });

  it('shows skeleton states while loading', () => {
    vi.mocked(useDashboardKPIsPeriod).mockReturnValue(
      queryResult<KPIPeriodResult>({ data: null, isLoading: true, isError: false })
    );

    renderWithProviders(<Index />);

    // Check for shimmer element which is part of skeletons
    const shimmer = document.querySelector('.animate-shimmer');
    expect(shimmer).toBeTruthy();
  });

  /**
   * ATENÇÃO — este teste mudou de expectativa de propósito.
   *
   * Antes ele exigia a cópia de ONBOARDING ("Comece sua jornada") com
   * `isError: true`, ou seja: codificava o bug como comportamento esperado.
   * Consulta quebrada (RLS, rede) mostrava ao cliente pagante a tela de
   * "registre seu primeiro faturamento", como se ele não tivesse vendas.
   *
   * Agora exige a mensagem de falha. A parte de "recovery" (trocar o período
   * refaz a consulta) continua sendo verificada, que era o outro valor do
   * teste original.
   */
  it('handles data fetch failure and recovery', async () => {
    vi.mocked(useDashboardKPIsPeriod).mockReturnValue(
      queryResult<KPIPeriodResult>({
        data: null,
        isLoading: false,
        isError: true,
        error: new Error('Fetch failed'),
      })
    );

    renderWithProviders(<Index />);

    expect(
      screen.getByText(/não conseguimos carregar seus indicadores/i)
    ).toBeInTheDocument();
    // E NÃO a tela de onboarding, que diria ao cliente que ele não tem vendas.
    expect(screen.queryByText(/Comece sua jornada/i)).not.toBeInTheDocument();

    // Recover
    const weekOption = screen.getByRole('button', { name: 'Semana' });
    fireEvent.click(weekOption);

    await waitFor(() => {
      expect(useDashboardKPIsPeriod).toHaveBeenCalledWith('week', '123', 'closer');
    });
  });

  /**
   * Segundo caminho para a mesma tela errada, que nenhum teste cobria: com
   * `networkMode: 'offlineFirst'` (App.tsx) e sem internet, a 1ª tentativa
   * falha e o retry fica PAUSADO — `isError` continua false, `isLoading` false
   * e `data` undefined. Verificado no fonte instalado:
   * @tanstack/query-core/src/retryer.ts:183-185 e :277.
   */
  it('offline com retry pausado mostra falha, não onboarding', () => {
    vi.mocked(useDashboardKPIsPeriod).mockReturnValue(
      queryResult<KPIPeriodResult>({
        data: null,
        isLoading: false,
        isError: false,
        fetchStatus: 'paused',
      })
    );

    renderWithProviders(<Index />);

    expect(
      screen.getByText(/não conseguimos carregar seus indicadores/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Comece sua jornada/i)).not.toBeInTheDocument();
  });

  it('sem erro e sem dados, a tela de boas-vindas continua aparecendo', () => {
    vi.mocked(useDashboardKPIsPeriod).mockReturnValue(
      queryResult<KPIPeriodResult>({
        data: null,
        isLoading: false,
        isError: false,
        fetchStatus: 'idle',
      })
    );

    renderWithProviders(<Index />);

    // Cliente novo de verdade: o onboarding é o correto aqui.
    expect(screen.getByText(/Comece sua jornada/i)).toBeInTheDocument();
  });

  it('renders correct modules for Closer role', () => {
    vi.mocked(useAuth).mockReturnValue({
      salesperson: { ...mockSalesperson, role: 'closer' },
    } as ReturnType<typeof useAuth>);

    renderWithProviders(<Index />);

    expect(screen.getByText('Faturamento Total')).toBeInTheDocument();
    expect(screen.getByText('Venda Ativação')).toBeInTheDocument();
  });

  it('renders correct modules for SDR role', () => {
    vi.mocked(useAuth).mockReturnValue({
      salesperson: { ...mockSalesperson, role: 'sdr' },
    } as ReturnType<typeof useAuth>);
    vi.mocked(useDashboardKPIsPeriod).mockReturnValue({
      data: {
        ...mockKPIs,
        current: { ...mockKPIs.current, meetingsScheduled: 15, qualifiedLeads: 20 },
      },
      isLoading: false,
    } as ReturnType<typeof useDashboardKPIsPeriod>);

    renderWithProviders(<Index />);

    expect(screen.getByText('Taxa de Agendamento')).toBeInTheDocument();
    expect(screen.getByText('Reuniões Agendadas')).toBeInTheDocument();
  });
});
