import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('recharts', () => {
  const Nulo = ({ children }: { children?: unknown }) => <div>{children as never}</div>;
  return {
    ResponsiveContainer: Nulo,
    AreaChart: Nulo,
    Area: Nulo,
    XAxis: Nulo,
    YAxis: Nulo,
    CartesianGrid: Nulo,
    Tooltip: Nulo,
    ReferenceLine: Nulo,
  };
});

const hooks = vi.hoisted(() => ({
  useRevenueForecastData: vi.fn(),
  useStageProbabilities: vi.fn(),
}));

vi.mock('@tanstack/react-query', async importOriginal => {
  const real = await importOriginal<typeof import('@tanstack/react-query')>();
  return { ...real, useQuery: () => hooks.useRevenueForecastData() };
});
vi.mock('@/hooks/useStageProbabilities', () => ({
  useStageProbabilities: () => hooks.useStageProbabilities(),
}));

const { RevenueForecast } = await import('./RevenueForecast');

const AGORA = new Date('2026-12-13T12:00:00Z');

const DADOS = {
  currentSales: [
    {
      id: '1',
      amount: 1000,
      status: 'won',
      created_at: AGORA.toISOString(),
      salesperson_id: 'sp1',
    },
  ],
  pipeline: [],
  goals: [{ salesperson_id: 'sp1', goal_amount: 5000 }],
  history: [],
  now: AGORA,
  monthStart: new Date('2026-12-01T00:00:00Z'),
  monthEnd: new Date('2026-12-31T23:59:59Z'),
};

describe('RevenueForecast', () => {
  it('mostra mensagem de falha em vez de projeção zerada quando a leitura falha', () => {
    hooks.useRevenueForecastData.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    });
    hooks.useStageProbabilities.mockReturnValue({ data: undefined });
    render(<RevenueForecast />);
    expect(
      screen.getByText('Não foi possível carregar a projeção de receita')
    ).toBeTruthy();
    expect(screen.queryByText('Sem dados para projeção')).toBeNull();
  });

  it('mostra a projeção real quando a consulta responde', () => {
    hooks.useRevenueForecastData.mockReturnValue({
      data: DADOS,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    hooks.useStageProbabilities.mockReturnValue({ data: undefined });
    render(<RevenueForecast />);
    expect(
      screen.queryByText('Não foi possível carregar a projeção de receita')
    ).toBeNull();
    expect(screen.queryByText('Sem dados para projeção')).toBeNull();
  });
});
