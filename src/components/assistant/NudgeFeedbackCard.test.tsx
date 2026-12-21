import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  retorno: {
    data: null as unknown,
    isLoading: false,
    error: null as unknown,
  },
}));

vi.mock('@/hooks/assistant/useNudgeFeedbackStats', () => ({
  useNudgeFeedbackStats: () => estado.retorno,
}));

const { NudgeFeedbackCard } = await import('./NudgeFeedbackCard');

describe('NudgeFeedbackCard', () => {
  beforeEach(() => {
    estado.retorno = { data: null, isLoading: false, error: null };
  });

  it('mostra a taxa de aceite e os contadores do feedback gravado', () => {
    estado.retorno = {
      data: {
        total: 5,
        accepted: 3,
        dismissed: 1,
        pending: 1,
        answered: 4,
        acceptanceRate: 75,
        lastNudgeAt: '2026-12-15T10:00:00.000Z',
      },
      isLoading: false,
      error: null,
    };

    render(<NudgeFeedbackCard salespersonId="sp1" />);

    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(
      screen.getByRole('meter', { name: 'Taxa de aceite das sugestões do assistente' })
    ).toHaveAttribute('aria-valuenow', '75');
    expect(screen.getByText('Aceitas').closest('div')).toHaveTextContent('3');
    expect(screen.getByText('Descartadas').closest('div')).toHaveTextContent('1');
  });

  it('distingue falha de leitura de ausencia de nudge', () => {
    estado.retorno = { data: null, isLoading: false, error: new Error('timeout') };

    render(<NudgeFeedbackCard salespersonId="sp1" />);

    expect(
      screen.getByText('Não foi possível carregar a taxa de aceite das sugestões.')
    ).toBeInTheDocument();
  });

  it('estado vazio explica quando a taxa vai aparecer', () => {
    estado.retorno = {
      data: {
        total: 0,
        accepted: 0,
        dismissed: 0,
        pending: 0,
        answered: 0,
        acceptanceRate: null,
        lastNudgeAt: null,
      },
      isLoading: false,
      error: null,
    };

    render(<NudgeFeedbackCard salespersonId="sp1" />);

    expect(screen.getByText(/Nenhuma sugestão proativa/)).toBeInTheDocument();
  });
});
