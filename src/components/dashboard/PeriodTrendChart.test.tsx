import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const estado: { isError: boolean; data: unknown[] } = { isError: false, data: [] };

vi.mock('@/hooks/usePeriodTrend', () => ({
  usePeriodTrend: () => ({
    data: estado.isError ? undefined : estado.data,
    isLoading: false,
    isFetching: false,
    isError: estado.isError,
    refetch: vi.fn(),
  }),
}));

async function renderChart() {
  const { PeriodTrendChart } = await import('./PeriodTrendChart');
  return render(<PeriodTrendChart />);
}

describe('PeriodTrendChart', () => {
  beforeEach(() => {
    estado.isError = false;
    estado.data = [];
  });

  it('falha de leitura nao vira "no telemetry available"', async () => {
    estado.isError = true;
    await renderChart();

    expect(screen.getByText(/Não foi possível carregar a tendência/i)).toBeTruthy();
    expect(screen.queryByText(/No telemetry available/i)).toBeNull();
  });

  it('periodo realmente sem venda continua mostrando o estado vazio', async () => {
    await renderChart();

    expect(screen.getByText(/No telemetry available/i)).toBeTruthy();
    expect(screen.queryByText(/Não foi possível carregar a tendência/i)).toBeNull();
  });
});
