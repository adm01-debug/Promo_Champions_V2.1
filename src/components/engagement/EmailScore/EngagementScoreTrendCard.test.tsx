import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  leaderboard: vi.fn(),
  history: vi.fn(),
}));

vi.mock('@/hooks/engagement/useEmailEngagementScore', () => ({
  useEmailEngagementLeaderboard: mocks.leaderboard,
  useEmailEngagementScoreHistory: mocks.history,
}));

const SEM_HISTORICO = {
  data: { pontos: [], primeiro: null, ultimo: null, variacao: 0, direcao: 'estavel' },
  isLoading: false,
  error: null,
};

describe('mensagemDeErro', () => {
  it('traduz bloqueio de RLS', async () => {
    const { mensagemDeErro } = await import('./EngagementScoreTrendCard');
    expect(mensagemDeErro({ message: 'permission denied for table x' })).toContain(
      'não tem acesso'
    );
  });

  it('cai no texto genérico sem mensagem', async () => {
    const { mensagemDeErro } = await import('./EngagementScoreTrendCard');
    expect(mensagemDeErro(null)).toBe('Falha ao carregar o histórico de engajamento.');
  });
});

describe('faixaAtual', () => {
  it('aceita faixas conhecidas e cai em cold no resto', async () => {
    const { faixaAtual } = await import('./EngagementScoreTrendCard');
    expect(faixaAtual('champion')).toBe('champion');
    expect(faixaAtual('qualquer-coisa')).toBe('cold');
    expect(faixaAtual(undefined)).toBe('cold');
  });
});

describe('EngagementScoreTrendCard', () => {
  it('pede para escolher um negócio antes de qualquer gráfico', async () => {
    mocks.leaderboard.mockReturnValue({ data: [], isLoading: false });
    mocks.history.mockReturnValue(SEM_HISTORICO);
    const { EngagementScoreTrendCard } = await import('./EngagementScoreTrendCard');
    render(<EngagementScoreTrendCard />);
    expect(screen.getByText(/Escolha um negócio acima/i)).toBeInTheDocument();
  });

  it('mostra o título da tela', async () => {
    mocks.leaderboard.mockReturnValue({ data: [], isLoading: false });
    mocks.history.mockReturnValue(SEM_HISTORICO);
    const { EngagementScoreTrendCard } = await import('./EngagementScoreTrendCard');
    render(<EngagementScoreTrendCard />);
    expect(screen.getByText(/Esquentou ou esfriou/i)).toBeInTheDocument();
  });

  it('oferece os dois filtros de período', async () => {
    mocks.leaderboard.mockReturnValue({ data: [], isLoading: false });
    mocks.history.mockReturnValue(SEM_HISTORICO);
    const { EngagementScoreTrendCard } = await import('./EngagementScoreTrendCard');
    render(<EngagementScoreTrendCard />);
    expect(screen.getByLabelText('Período')).toBeInTheDocument();
    expect(screen.getByLabelText('Negócio')).toBeInTheDocument();
  });
});
