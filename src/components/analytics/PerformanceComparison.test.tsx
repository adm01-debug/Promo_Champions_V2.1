import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const hook = vi.hoisted(() => ({ usePerformanceComparison: vi.fn() }));

vi.mock('@/hooks/usePerformanceComparison', () => hook);
vi.mock('./performance/PerformanceCharts', () => ({ PerformanceCharts: () => null }));

const { PerformanceComparison } = await import('./PerformanceComparison');

describe('PerformanceComparison', () => {
  it('mostra mensagem de falha em vez de "sem dados" quando a leitura falha', () => {
    hook.usePerformanceComparison.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    });
    render(<PerformanceComparison />);
    expect(
      screen.getByText('Não foi possível carregar o comparativo de performance')
    ).toBeTruthy();
    expect(screen.queryByText('Nenhum dado disponível para comparação')).toBeNull();
  });

  it('mostra "sem dados" quando a equipe realmente nao tem vendedor ativo', () => {
    hook.usePerformanceComparison.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    render(<PerformanceComparison />);
    expect(screen.getByText('Nenhum dado disponível para comparação')).toBeTruthy();
  });
});
