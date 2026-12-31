import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { GamifiedProfile } from '@/components/competitive/GamifiedProfile';
import { SDRAchievementTracker } from '@/components/sdr/SDRAchievementTracker';
import { LevelBadge } from './LevelBadge';

/** No nível 20 não existe nível 21: nenhuma tela pode prometer um próximo. */

vi.mock('@/hooks/gamification/useGamifiedProfile', () => ({
  useGamifiedProfile: () => ({
    isLoading: false,
    isError: false,
    data: { name: 'Vendedor Máximo', totalXp: 75000, totalSales: 0, rank: 1 },
  }),
}));

vi.mock('@/hooks/gamification/useSalespersonXP', async importOriginal => ({
  ...(await importOriginal<typeof import('@/hooks/gamification/useSalespersonXP')>()),
  useAllSalespeopleXP: () => ({
    data: [{ salesperson_id: 'sp-1', total_xp: 75000, salespeople: { role: 'sdr' } }],
  }),
}));

vi.mock('@/hooks/gamification/useAchievements', () => ({
  useSalespersonStreak: () => ({ data: undefined }),
}));

vi.mock('@/components/profile/MyRaceCarMiniCard', () => ({
  MyRaceCarMiniCard: () => null,
}));

describe('nível máximo', () => {
  it('perfil gamificado da arena mostra "Nível máximo" sem contador x/0', () => {
    render(<GamifiedProfile />);

    expect(screen.getByText('Nível máximo')).toBeInTheDocument();
    expect(screen.queryByText(/21/)).not.toBeInTheDocument();
    expect(screen.queryByText('0/0 XP')).not.toBeInTheDocument();
  });

  it('destaque de SDR não fala em nível 21', () => {
    render(<SDRAchievementTracker />);

    expect(screen.getAllByText('Nível máximo')).toHaveLength(2);
    expect(screen.queryByText(/Nível 21/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Faltam/)).not.toBeInTheDocument();
  });

  it('selo do ranking não diz "para o próximo"', async () => {
    render(<LevelBadge totalXP={75000} />);
    fireEvent.focus(screen.getByText(/Nv\. 20/));

    expect(
      (await screen.findAllByText(/Nível 20 • Nível máximo/))[0]
    ).toBeInTheDocument();
    expect(screen.queryByText(/para o próximo/)).not.toBeInTheDocument();
  });
});
