import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PrizeWheel } from './PrizeWheel';

const mockPrizes = vi.fn();
const mockWheel = vi.fn();
const mockRoles = vi.fn();

vi.mock('@/hooks/gamification/usePrizeWheel', () => ({
  usePrizeWheel: () => mockWheel(),
  usePrizeWheelPrizes: () => mockPrizes(),
}));
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => mockRoles() }));
vi.mock('./GerenciarPremios', () => ({
  GerenciarPremios: () => <button type="button">Configurar prêmios</button>,
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const roda = [
  { id: 'a', label: '+50 XP', type: 'xp', value: 50, color: '#3B82F6', probability: 25 },
  {
    id: 'b',
    label: '+100 XP',
    type: 'xp',
    value: 100,
    color: '#8B5CF6',
    probability: 20,
  },
];

describe('PrizeWheel', () => {
  beforeAll(() => {
    // jsdom não implementa canvas; sem contexto a roda simplesmente não desenha.
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
  });

  beforeEach(() => {
    mockPrizes.mockReset();
    mockWheel.mockReset();
    mockRoles.mockReset();
    mockWheel.mockReturnValue({
      availableSpins: 2,
      history: [],
      spin: { mutateAsync: vi.fn() },
    });
    mockRoles.mockReturnValue({ isAdmin: false });
  });

  it('com prêmios configurados libera o giro ao vendedor com saldo', () => {
    mockPrizes.mockReturnValue({ data: roda, isLoading: false, isError: false });
    render(<PrizeWheel salespersonId="s1" />);
    expect(
      (screen.getByRole('button', { name: /Girar a Roda/ }) as HTMLButtonElement).disabled
    ).toBe(false);
    expect(screen.queryByText(/ainda não tem prêmios/)).toBeNull();
  });

  it('sem prêmios configurados bloqueia o giro e explica', () => {
    mockPrizes.mockReturnValue({ data: [], isLoading: false, isError: false });
    render(<PrizeWheel salespersonId="s1" />);
    expect(
      (screen.getByRole('button', { name: /Girar a Roda/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(screen.getByText(/A roda ainda não tem prêmios configurados/)).toBeTruthy();
  });

  it('enquanto carrega os prêmios não deixa girar nem acusa erro', () => {
    mockPrizes.mockReturnValue({ data: undefined, isLoading: true, isError: false });
    render(<PrizeWheel salespersonId="s1" />);
    expect(
      (screen.getByRole('button', { name: /Girar a Roda/ }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(screen.queryByText(/ainda não tem prêmios/)).toBeNull();
  });

  it('mostra erro quando os prêmios não carregam', () => {
    mockPrizes.mockReturnValue({ data: undefined, isLoading: false, isError: true });
    render(<PrizeWheel salespersonId="s1" />);
    expect(screen.getByText(/Não foi possível carregar os prêmios da roda/)).toBeTruthy();
  });

  it('só o admin vê Configurar prêmios', () => {
    mockPrizes.mockReturnValue({ data: roda, isLoading: false, isError: false });
    const { unmount } = render(<PrizeWheel salespersonId="s1" />);
    expect(screen.queryByRole('button', { name: /Configurar prêmios/ })).toBeNull();
    unmount();
    mockRoles.mockReturnValue({ isAdmin: true });
    render(<PrizeWheel salespersonId="s1" />);
    expect(screen.getByRole('button', { name: /Configurar prêmios/ })).toBeTruthy();
  });
});
