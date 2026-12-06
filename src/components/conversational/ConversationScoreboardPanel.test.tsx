import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ConversationScoreboardPanel } from './ConversationScoreboardPanel';

const state: { data: unknown; isLoading: boolean; error: unknown } = {
  data: {
    rows: [],
    totals: { analyses: 0, positive_pct: 0, avg_buying_signals: 0, avg_objections: 0 },
  },
  isLoading: false,
  error: null,
};

vi.mock('@/hooks/conversation-intelligence/useConversationScoreboard', () => ({
  useConversationScoreboard: () => state,
}));

describe('ConversationScoreboardPanel', () => {
  it('mostra estado vazio quando ninguém analisou conversa', () => {
    state.data = {
      rows: [],
      totals: { analyses: 0, positive_pct: 0, avg_buying_signals: 0, avg_objections: 0 },
    };

    render(<ConversationScoreboardPanel />);

    expect(screen.getByText(/analise uma ligação/i)).toBeInTheDocument();
  });

  it('lista o analista com o percentual positivo e as médias', () => {
    state.data = {
      rows: [
        {
          user_id: 'u1',
          user_name: 'Ana Vendedora',
          total_analyses: 10,
          positive_count: 6,
          negative_count: 2,
          neutral_count: 1,
          mixed_count: 1,
          positive_pct: 60,
          avg_buying_signals: 3,
          avg_risk_signals: 1,
          avg_objections: 2,
          last_analysis_at: '2026-12-04T10:00:00.000Z',
        },
      ],
      totals: {
        analyses: 10,
        positive_pct: 60,
        avg_buying_signals: 3,
        avg_objections: 2,
      },
    };

    render(<ConversationScoreboardPanel />);

    expect(screen.getByText('Ana Vendedora')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
    expect(screen.getByText('3.00')).toBeInTheDocument();
    expect(screen.getByText(/10 análises/)).toBeInTheDocument();
  });

  it('mostra o erro de carregamento', () => {
    state.error = new Error('falhou a view');

    render(<ConversationScoreboardPanel />);

    expect(screen.getByText(/falhou a view/)).toBeInTheDocument();
    state.error = null;
  });
});
