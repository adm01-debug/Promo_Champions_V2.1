import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';

type Resultado = { data: unknown; error: unknown };

const estado: { car: Resultado } = {
  car: {
    data: { car_number: 7, primary_color: '#111', nickname: 'Foguete' },
    error: null,
  },
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => {
      const query: Record<string, unknown> = {};
      query.select = () => query;
      query.eq = () => query;
      query.maybeSingle = () => Promise.resolve(estado.car);
      return query;
    },
  },
}));

vi.mock('@/hooks/race/useRaceSeason', () => ({
  useRaceSeason: () => ({ data: { id: 'season-1' } }),
}));
vi.mock('@/hooks/race/useRaceLeaderboard', () => ({
  useRaceLeaderboard: () => ({ data: [] }),
}));
vi.mock('@/hooks/race/useRaceBadges', () => ({
  useRaceBadges: () => ({ data: [] }),
}));

const { MyRaceCarMiniCard } = await import('./MyRaceCarMiniCard');

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(
        MemoryRouter,
        null,
        createElement(MyRaceCarMiniCard, { salespersonId: 'sp-1' })
      )
    )
  );
}

describe('MyRaceCarMiniCard', () => {
  beforeEach(() => {
    estado.car = {
      data: { car_number: 7, primary_color: '#111', nickname: 'Foguete' },
      error: null,
    };
  });

  it('mostra o carro quando a leitura responde normalmente', async () => {
    renderCard();
    expect(await screen.findByText('Foguete')).toBeTruthy();
  });

  it('não mostra o card como "sem carro" quando a leitura falha', async () => {
    estado.car = { data: null, error: new Error('boom') };
    const { container } = renderCard();

    await waitFor(() =>
      expect(container.querySelector('.border-primary\\/30')).toBeNull()
    );
  });
});
