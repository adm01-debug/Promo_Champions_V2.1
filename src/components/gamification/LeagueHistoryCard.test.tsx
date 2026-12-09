import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
}));
vi.mock('@/integrations/supabase/client', async () => {
  const { criarClienteMock } = await import('@/test/supabaseTabelasMock');
  return {
    supabase: { from: (t: string) => criarClienteMock(estado.respostas).from(t) },
  };
});

import { LeagueHistoryCard } from './LeagueHistoryCard';

const renderCard = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LeagueHistoryCard />
    </QueryClientProvider>
  );

describe('LeagueHistoryCard', () => {
  beforeEach(() => {
    estado.respostas = {};
  });

  it('vazio', async () => {
    renderCard();
    expect(await screen.findByText(/primeiro fechamento semanal/)).toBeInTheDocument();
  });

  it('lista semanas com promoção e rebaixamento', async () => {
    estado.respostas.league_history = {
      data: [
        {
          id: '1',
          league_id: 'l1',
          rank_achieved: 1,
          xp_earned: 900,
          season_date: '2026-12-07',
          promoted: true,
          demoted: false,
          leagues: { name: 'Prata', tier: 2, icon: '🥈' },
        },
        {
          id: '2',
          league_id: 'l2',
          rank_achieved: 9,
          xp_earned: 100,
          season_date: '2026-11-30',
          promoted: false,
          demoted: true,
          leagues: { name: 'Bronze', tier: 1, icon: '🥉' },
        },
      ],
      error: null,
    };
    renderCard();
    expect(await screen.findByText('Promovido')).toBeInTheDocument();
    expect(screen.getByText('Rebaixado')).toBeInTheDocument();
    expect(screen.getByText(/1 promoções · 1 rebaixamentos/)).toBeInTheDocument();
  });

  it('erro', async () => {
    estado.respostas.league_history = { data: null, error: { message: 'boom' } };
    renderCard();
    expect(
      await screen.findByText(/Não foi possível carregar o histórico/)
    ).toBeInTheDocument();
  });
});
