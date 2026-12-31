import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import Vendedores from './Vendedores';

vi.mock('@/hooks/sales/useSalespeople', () => ({
  useSalespeopleRanking: () => ({
    data: [{ id: 'sp-1', name: 'Máximo', commission: 0, totalSales: 0, goalProgress: 0 }],
    isLoading: false,
    error: null,
  }),
}));
vi.mock('@/hooks/gamification/useGamificationData', () => ({
  useGamificationData: () => ({
    data: [{ salesperson_id: 'sp-1', level: 20, xpInLevel: 0, xpToNext: 0 }],
  }),
}));
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => ({ isAdmin: false }) }));
vi.mock('@/components/gamification/GamificationCard', () => ({
  GamificationCard: ({ xpToNext }: { xpToNext: number }) => (
    <span data-testid="xp-to-next">{xpToNext}</span>
  ),
}));
vi.mock('@/components/vendedores/SalespersonForm', () => ({
  SalespersonForm: () => null,
}));
vi.mock('@/components/ranking/SendRankingNotificationsButton', () => ({
  SendRankingNotificationsButton: () => null,
}));
vi.mock('@/components/admin/InviteUserDialog', () => ({ InviteUserDialog: () => null }));
vi.mock('@/components/vendedores/GoalEditDialog', () => ({ GoalEditDialog: () => null }));
vi.mock('@/components/vendedores/SalesChart', () => ({ SalesChart: () => null }));
vi.mock('@/components/gamification/CelebrationTestButtons', () => ({
  CelebrationTestButtons: () => null,
}));
vi.mock('@/components/gamification/LeagueCard', () => ({ LeagueCard: () => null }));
vi.mock('@/components/vendedores/SummaryCards', () => ({ SummaryCards: () => null }));

describe('Vendedores', () => {
  it('no nível máximo repassa xpToNext 0 ao cartão, sem trocar por 100', async () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <Vendedores />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(await screen.findByTestId('xp-to-next')).toHaveTextContent(/^0$/);
  });
});
