import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GamifiedProfile } from '@/hooks/gamification/useGamifiedProfile';

/**
 * Regressao do Perfil Gamer: a pagina passava user.id (auth.users.id) para
 * hooks que filtram por salespeople.id / salesperson_id, entao ranking, XP,
 * streak, liga e conquistas vinham sempre vazios. O id certo e o do cadastro
 * de vendedor, resolvido por auth_user_id no AuthContext.
 */

const AUTH_USER_ID = 'auth-user-0000-0000';
const SALESPERSON_ID = 'sp-1111-2222';

const authState: {
  salesperson: { id: string } | null;
  isLoading: boolean;
} = { salesperson: { id: SALESPERSON_ID }, isLoading: false };

const idsRecebidos: {
  perfil: Array<string | undefined>;
  xp: Array<string | undefined>;
  badges: Array<string | undefined>;
} = { perfil: [], xp: [], badges: [] };

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: AUTH_USER_ID },
    salesperson: authState.salesperson,
    isLoading: authState.isLoading,
  }),
}));

vi.mock('@/hooks/gamification/useGamifiedProfile', () => ({
  useGamifiedProfile: (salespersonId?: string) => {
    idsRecebidos.perfil.push(salespersonId);
    return {
      data: salespersonId
        ? ({
            id: salespersonId,
            name: 'Vendedor Logado',
            avatar_url: null,
            role: 'closer',
            rank: 3,
            totalSales: 12000,
            dealsCount: 4,
            currentStreak: 2,
            longestStreak: 7,
            league: 'Liga Ouro',
            leaguePoints: 120,
            badgeCount: 5,
            totalXp: 400,
            kudosReceived: 9,
            h2hWins: 2,
            h2hLosses: 1,
          } satisfies GamifiedProfile)
        : null,
      isLoading: false,
    };
  },
}));

vi.mock('@/hooks/gamification/useSalespersonXP', async importOriginal => {
  const original =
    await importOriginal<typeof import('@/hooks/gamification/useSalespersonXP')>();
  return {
    ...original,
    useSalespersonXP: (salespersonId?: string) => {
      idsRecebidos.xp.push(salespersonId);
      return { data: null };
    },
  };
});

vi.mock('@/components/competitive/BadgesGallery', () => ({
  BadgesGallery: ({ salespersonId }: { salespersonId?: string }) => {
    idsRecebidos.badges.push(salespersonId);
    return <div data-testid="badges-gallery" />;
  },
}));

vi.mock('@/components/gamification/LeagueHistoryCard', () => ({
  LeagueHistoryCard: () => <div data-testid="league-history" />,
}));

vi.mock('@/components/profile/EditarMeuPerfilDialog', () => ({
  EditarMeuPerfilDialog: () => <div data-testid="editar-perfil" />,
}));

import GamifiedProfilePage from './GamifiedProfilePage';

function renderPage() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <GamifiedProfilePage />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('GamifiedProfilePage', () => {
  beforeEach(() => {
    authState.salesperson = { id: SALESPERSON_ID };
    authState.isLoading = false;
    idsRecebidos.perfil = [];
    idsRecebidos.xp = [];
    idsRecebidos.badges = [];
  });

  it('busca perfil, XP e conquistas pelo id de vendedor, nunca pelo id de login', () => {
    renderPage();

    expect(idsRecebidos.perfil).toContain(SALESPERSON_ID);
    expect(idsRecebidos.xp).toContain(SALESPERSON_ID);
    expect(idsRecebidos.badges).toContain(SALESPERSON_ID);

    expect(idsRecebidos.perfil).not.toContain(AUTH_USER_ID);
    expect(idsRecebidos.xp).not.toContain(AUTH_USER_ID);
    expect(idsRecebidos.badges).not.toContain(AUTH_USER_ID);
  });

  it('mostra o perfil do vendedor quando o id resolve', () => {
    renderPage();

    expect(screen.getByText('Vendedor Logado')).toBeInTheDocument();
    expect(screen.getByText('Rank #3')).toBeInTheDocument();
    expect(screen.getByTestId('badges-gallery')).toBeInTheDocument();
  });

  it('usuario sem vendedor vinculado ve o motivo, nao um perfil em branco', () => {
    authState.salesperson = null;
    renderPage();

    expect(
      screen.getByText('Sua conta não está ligada a um vendedor')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('badges-gallery')).not.toBeInTheDocument();
    expect(idsRecebidos.perfil.every(id => id === undefined)).toBe(true);
  });

  it('enquanto o vendedor carrega mostra esqueleto, nao o estado vazio', () => {
    authState.salesperson = null;
    authState.isLoading = true;
    renderPage();

    expect(
      screen.queryByText('Sua conta não está ligada a um vendedor')
    ).not.toBeInTheDocument();
  });
});
