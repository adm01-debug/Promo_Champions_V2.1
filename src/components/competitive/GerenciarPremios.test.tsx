import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { GerenciarPremios } from './GerenciarPremios';

const mockCatalogo = vi.fn();
const mockCriar = vi.fn();
const mockAtualizar = vi.fn();
const mockApagar = vi.fn();
const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock('@/hooks/gamification/useManagePrizeWheel', () => ({
  usePrizeWheelCatalog: () => mockCatalogo(),
  useCreatePrize: () => ({ mutate: mockCriar, isPending: false }),
  useUpdatePrize: () => ({ mutate: mockAtualizar, isPending: false }),
  useDeletePrize: () => ({ mutate: mockApagar, isPending: false }),
}));

vi.mock('sonner', () => ({
  toast: {
    error: (...a: unknown[]) => mockToastError(...a),
    success: (...a: unknown[]) => mockToastSuccess(...a),
  },
}));

const premio = (id: string, label: string, over: Record<string, unknown> = {}) => ({
  id,
  label,
  prize_type: 'xp',
  prize_value: 50,
  color: '#3B82F6',
  probability: 25,
  is_active: true,
  sort_order: 0,
  ...over,
});

const comPremios = (lista: ReturnType<typeof premio>[]) =>
  mockCatalogo.mockReturnValue({ data: lista, isLoading: false, isError: false });

const abrir = () =>
  fireEvent.click(screen.getByRole('button', { name: /Configurar prêmios/ }));

describe('GerenciarPremios', () => {
  beforeEach(() => {
    [
      mockCatalogo,
      mockCriar,
      mockAtualizar,
      mockApagar,
      mockToastError,
      mockToastSuccess,
    ].forEach(m => m.mockReset());
  });

  it('lista os prêmios com a chance real de cada ativo e marca os inativos', () => {
    comPremios([
      premio('a', '+50 XP', { probability: 25 }),
      premio('b', '+100 XP', { probability: 75, prize_value: 100 }),
      premio('c', '+1 XP', { probability: 50, is_active: false }),
    ]);
    render(<GerenciarPremios />);
    abrir();
    expect(screen.getByText('25%')).toBeTruthy();
    expect(screen.getByText('75%')).toBeTruthy();
    expect(screen.getByText('Inativo')).toBeTruthy();
    expect(screen.getByText('Soma dos pesos ativos: 100')).toBeTruthy();
  });

  it('sem prêmios avisa que a roda não gira', () => {
    comPremios([]);
    render(<GerenciarPremios />);
    abrir();
    expect(screen.getByText(/Sem prêmio ativo a roda não gira/)).toBeTruthy();
  });

  it('mostra erro de carregamento', () => {
    mockCatalogo.mockReturnValue({ data: undefined, isLoading: false, isError: true });
    render(<GerenciarPremios />);
    abrir();
    expect(screen.getByText(/Não foi possível carregar os prêmios/)).toBeTruthy();
  });

  it('cadastra prêmio novo na próxima posição da roda', () => {
    comPremios([premio('a', '+50 XP', { sort_order: 3 })]);
    render(<GerenciarPremios />);
    abrir();
    fireEvent.click(screen.getByRole('button', { name: /Novo prêmio/ }));
    fireEvent.change(screen.getByLabelText('Nome na roda'), {
      target: { value: '+75 XP' },
    });
    fireEvent.change(screen.getByLabelText('Quantidade de XP'), {
      target: { value: '75' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(mockCriar).toHaveBeenCalledTimes(1);
    expect(mockCriar.mock.calls[0]?.[0]).toEqual({
      payload: {
        label: '+75 XP',
        prize_type: 'xp',
        prize_value: 75,
        color: '#3B82F6',
        probability: 10,
        is_active: true,
      },
      sortOrder: 4,
    });
    act(() => mockCriar.mock.calls[0]?.[1].onSuccess());
    expect(mockToastSuccess).toHaveBeenCalledWith('Prêmio cadastrado');
  });

  it('recusa XP acima do limite e nome repetido sem chamar o banco', () => {
    comPremios([premio('a', '+50 XP')]);
    render(<GerenciarPremios />);
    abrir();
    fireEvent.click(screen.getByRole('button', { name: /Novo prêmio/ }));
    fireEvent.change(screen.getByLabelText('Nome na roda'), {
      target: { value: '+50 xp' },
    });
    fireEvent.change(screen.getByLabelText('Quantidade de XP'), {
      target: { value: '9999' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(mockCriar).not.toHaveBeenCalled();
    expect(screen.getByText('Já existe um prêmio com esse nome')).toBeTruthy();
    expect(screen.getByText('Informe um número de 1 a 5000')).toBeTruthy();
  });

  it('mostra a causa quando o banco recusa', () => {
    comPremios([premio('a', '+50 XP')]);
    render(<GerenciarPremios />);
    abrir();
    fireEvent.click(screen.getByRole('button', { name: /Novo prêmio/ }));
    fireEvent.change(screen.getByLabelText('Nome na roda'), {
      target: { value: 'Novo' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    act(() => mockCriar.mock.calls[0]?.[1].onError({ code: '42501' }));
    expect(mockToastError).toHaveBeenCalledWith('Não foi possível salvar o prêmio', {
      description: 'Somente administradores podem configurar os prêmios.',
    });
  });

  it('edita um prêmio mantendo o próprio nome', () => {
    comPremios([premio('a', '+50 XP'), premio('b', '+100 XP', { prize_value: 100 })]);
    render(<GerenciarPremios />);
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Editar prêmio +50 XP' }));
    fireEvent.change(screen.getByLabelText('Peso (0 a 100)'), {
      target: { value: '40' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(mockAtualizar.mock.calls[0]?.[0]).toEqual({
      id: 'a',
      payload: {
        label: '+50 XP',
        prize_type: 'xp',
        prize_value: 50,
        color: '#3B82F6',
        probability: 40,
        is_active: true,
      },
    });
  });

  it('não deixa a roda sem prêmio sorteável (peso 0 no único ativo)', () => {
    comPremios([premio('a', '+50 XP')]);
    render(<GerenciarPremios />);
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Editar prêmio +50 XP' }));
    fireEvent.change(screen.getByLabelText('Peso (0 a 100)'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(mockAtualizar).not.toHaveBeenCalled();
    expect(
      screen.getByText(/ao menos um prêmio ativo com peso maior que 0/)
    ).toBeTruthy();
  });

  it('o último prêmio ativo não pode ser apagado; os demais, só depois de confirmar', () => {
    comPremios([premio('a', '+50 XP')]);
    const { unmount } = render(<GerenciarPremios />);
    abrir();
    expect(
      (screen.getByRole('button', { name: 'Apagar prêmio +50 XP' }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    unmount();

    comPremios([premio('a', '+50 XP'), premio('b', '+100 XP')]);
    render(<GerenciarPremios />);
    abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Apagar prêmio +100 XP' }));
    expect(mockApagar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(mockApagar.mock.calls[0]?.[0]).toBe('b');
  });
});
