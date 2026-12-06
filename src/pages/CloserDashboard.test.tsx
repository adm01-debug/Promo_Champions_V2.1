import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';

const estado: { isError: boolean } = { isError: false };

const metricasVazias = {
  current: {
    totalDeals: 0,
    closedDeals: 0,
    totalValue: 0,
    closedValue: 0,
    conversionRate: 0,
    avgDealSize: 0,
    inNegotiation: 0,
    inProposal: 0,
  },
  previous: {
    totalDeals: 0,
    closedDeals: 0,
    totalValue: 0,
    closedValue: 0,
    conversionRate: 0,
    avgDealSize: 0,
    inNegotiation: 0,
    inProposal: 0,
  },
  changes: { deals: 0, value: 0, conversion: 0 },
};

vi.mock('@/hooks/useCloserMetrics', () => ({
  useCloserMetrics: () => ({
    data: estado.isError ? undefined : metricasVazias,
    isLoading: false,
    isError: estado.isError,
    refetch: vi.fn(),
  }),
  useCloserPipeline: () => ({ data: [], isLoading: false }),
}));

vi.mock('@/components/closer/CloserPipeline', () => ({ CloserPipeline: () => null }));
vi.mock('@/components/closer/TopClosersRanking', () => ({
  TopClosersRanking: () => null,
}));
vi.mock('@/components/closer/RecentClosedDeals', () => ({
  RecentClosedDeals: () => null,
}));
vi.mock('@/components/closer/CloserRevenueComparison', () => ({
  CloserRevenueComparison: () => null,
}));
vi.mock('@/components/closer/CloserRevenueEvolution', () => ({
  CloserRevenueEvolution: () => null,
}));
vi.mock('@/components/closer/CloserHandoffs', () => ({ CloserHandoffs: () => null }));
vi.mock('@/components/atoms/LazySection', () => ({
  LazySection: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

async function renderPage() {
  const { default: CloserDashboard } = await import('./CloserDashboard');
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <CloserDashboard />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('CloserDashboard', () => {
  beforeEach(() => {
    estado.isError = false;
  });

  it('falha de leitura nao vira faturamento zerado', async () => {
    estado.isError = true;
    const { container } = await renderPage();

    expect(
      screen.getByText(/Não foi possível carregar as métricas de fechamento/i)
    ).toBeTruthy();
    expect(container.textContent).not.toContain('Faturamento Total');
    expect(container.textContent).not.toContain('Taxa de Conversão');
  });

  it('periodo realmente sem venda continua mostrando os cartoes', async () => {
    const { container } = await renderPage();

    expect(container.textContent).toContain('Faturamento Total');
    expect(
      screen.queryByText(/Não foi possível carregar as métricas de fechamento/i)
    ).toBeNull();
  });
});
