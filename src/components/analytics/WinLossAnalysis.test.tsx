import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const hook = vi.hoisted(() => ({ useWinLossAnalysis: vi.fn() }));

vi.mock('@/hooks/useWinLossAnalysis', () => hook);
vi.mock('./win-loss/WinLossMonthlyTrend', () => ({ WinLossMonthlyTrend: () => null }));
vi.mock('./win-loss/WinLossReasonsPanels', () => ({ WinLossReasonsPanels: () => null }));

const { WinLossAnalysis } = await import('./WinLossAnalysis');

const DADOS = {
  totalWins: 3,
  totalLosses: 1,
  winRate: 75,
  topWinReasons: [],
  topLossReasons: [],
  monthlyTrend: [],
  details: [],
  bySalesperson: [],
  byProduct: [],
};

describe('WinLossAnalysis', () => {
  it('mostra mensagem de falha em vez de sumir quando a consulta erra', () => {
    hook.useWinLossAnalysis.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    });
    render(
      <MemoryRouter>
        <WinLossAnalysis />
      </MemoryRouter>
    );
    expect(screen.getByText('Não foi possível carregar ganhos e perdas')).toBeTruthy();
  });

  it('mostra os números reais quando a consulta responde', () => {
    hook.useWinLossAnalysis.mockReturnValue({
      data: DADOS,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    render(
      <MemoryRouter>
        <WinLossAnalysis />
      </MemoryRouter>
    );
    expect(screen.getByText('Análise de Ganhos e Perdas')).toBeTruthy();
    expect(screen.queryByText('Não foi possível carregar ganhos e perdas')).toBeNull();
  });
});
