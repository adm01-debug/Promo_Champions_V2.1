import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { EscuderiasAdmin } from './EscuderiasAdmin';

const mockTemporadas = vi.fn();
const mockCarros = vi.fn();
const mockEquipes = vi.fn();
const mockCriar = vi.fn();
const mockAtualizar = vi.fn();
const mockApagar = vi.fn();
const mockAdicionar = vi.fn();
const mockRemover = vi.fn();
const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock('@/hooks/race/useRaceTeams', () => ({
  useRaceTeams: (...a: unknown[]) => mockEquipes(...a),
}));

vi.mock('@/hooks/race/useManageRaceTeams', () => ({
  useRaceSeasonOptions: () => mockTemporadas(),
  useRaceCarOptions: () => mockCarros(),
  useCreateRaceTeam: () => ({ mutate: mockCriar, isPending: false }),
  useUpdateRaceTeam: () => ({ mutate: mockAtualizar, isPending: false }),
  useDeleteRaceTeam: () => ({ mutate: mockApagar, isPending: false }),
  useAddRaceTeamMember: () => ({ mutate: mockAdicionar, isPending: false }),
  useRemoveRaceTeamMember: () => ({ mutate: mockRemover, isPending: false }),
}));

vi.mock('sonner', () => ({
  toast: {
    error: (...a: unknown[]) => mockToastError(...a),
    success: (...a: unknown[]) => mockToastSuccess(...a),
  },
}));

const equipe = (id: string, name: string, member_car_ids: string[] = []) => ({
  id,
  season_id: 's1',
  name,
  color_primary: '#dc2626',
  color_secondary: '#fbbf24',
  emoji: '🏎️',
  member_car_ids,
  member_count: member_car_ids.length,
  total_points: 0,
});

const estado = (equipes: ReturnType<typeof equipe>[]) => {
  mockTemporadas.mockReturnValue({
    data: [{ id: 's1', name: 'Q4 2026', status: 'active' }],
    isLoading: false,
    isError: false,
  });
  mockCarros.mockReturnValue({
    data: [
      { id: 'c1', car_number: 7, nickname: 'Trovão', seller_name: 'Ana' },
      { id: 'c2', car_number: 9, nickname: null, seller_name: 'Beto' },
    ],
    isError: false,
  });
  mockEquipes.mockReturnValue({ data: equipes, isLoading: false, isError: false });
};

describe('EscuderiasAdmin', () => {
  beforeEach(() => {
    [
      mockTemporadas,
      mockCarros,
      mockEquipes,
      mockCriar,
      mockAtualizar,
      mockApagar,
      mockAdicionar,
      mockRemover,
      mockToastError,
      mockToastSuccess,
    ].forEach(m => m.mockReset());
  });

  it('seleciona a temporada ativa e lista as escuderias dela', () => {
    estado([equipe('t1', 'Ferrari', ['c1'])]);
    render(<EscuderiasAdmin />);
    expect(mockEquipes).toHaveBeenLastCalledWith('s1');
    expect(screen.getByText('Ferrari')).toBeTruthy();
    expect(screen.getByText(/1 carro ·/)).toBeTruthy();
  });

  it('sem escuderias mostra o estado vazio', () => {
    estado([]);
    render(<EscuderiasAdmin />);
    expect(screen.getByText('Nenhuma escuderia nesta temporada.')).toBeTruthy();
  });

  it('sem temporada cadastrada orienta e não deixa criar', () => {
    mockTemporadas.mockReturnValue({ data: [], isLoading: false, isError: false });
    mockCarros.mockReturnValue({ data: [], isError: false });
    mockEquipes.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    render(<EscuderiasAdmin />);
    expect(screen.getByText(/Nenhuma temporada cadastrada/)).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: /Nova escuderia/ }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('cria escuderia na temporada selecionada', () => {
    estado([]);
    render(<EscuderiasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: /Nova escuderia/ }));
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'McLaren' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(mockCriar).toHaveBeenCalledTimes(1);
    expect(mockCriar.mock.calls[0]?.[0]).toEqual({
      seasonId: 's1',
      valores: {
        name: 'McLaren',
        emoji: '🏎️',
        color_primary: '#dc2626',
        color_secondary: '#fbbf24',
      },
    });
    act(() => mockCriar.mock.calls[0]?.[1].onSuccess());
    expect(mockToastSuccess).toHaveBeenCalledWith('Escuderia criada');
  });

  it('não salva sem nome nem com nome repetido', () => {
    estado([equipe('t1', 'Ferrari')]);
    render(<EscuderiasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: /Nova escuderia/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByText('Informe o nome da escuderia')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'ferrari' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(mockCriar).not.toHaveBeenCalled();
    expect(screen.getByText(/Já existe uma escuderia com esse nome/)).toBeTruthy();
  });

  it('mostra a causa quando o banco recusa', () => {
    estado([]);
    render(<EscuderiasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: /Nova escuderia/ }));
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'McLaren' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    act(() => mockCriar.mock.calls[0]?.[1].onError({ code: '42501' }));
    expect(mockToastError).toHaveBeenCalledWith('Não foi possível salvar a escuderia', {
      description: 'Somente administradores podem gerenciar escuderias.',
    });
  });

  it('edita mantendo o próprio nome', () => {
    estado([equipe('t1', 'Ferrari')]);
    render(<EscuderiasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: 'Editar escuderia Ferrari' }));
    fireEvent.change(screen.getByLabelText('Emoji'), { target: { value: '🔥' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(mockAtualizar.mock.calls[0]?.[0]).toEqual({
      id: 't1',
      valores: {
        name: 'Ferrari',
        emoji: '🔥',
        color_primary: '#dc2626',
        color_secondary: '#fbbf24',
      },
    });
  });

  it('só apaga depois de confirmar', () => {
    estado([equipe('t1', 'Ferrari', ['c1'])]);
    render(<EscuderiasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: 'Apagar escuderia Ferrari' }));
    expect(mockApagar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(mockApagar.mock.calls[0]?.[0]).toBe('t1');
  });

  it('lista os carros da escuderia e remove um', () => {
    estado([equipe('t1', 'Ferrari', ['c1'])]);
    render(<EscuderiasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: 'Carros' }));
    expect(screen.getByText('#7 Trovão — Ana')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remover #7 Trovão — Ana' }));
    expect(mockRemover.mock.calls[0]?.[0]).toEqual({ teamId: 't1', carId: 'c1' });
  });

  it('Adicionar fica desabilitado até escolher um carro', () => {
    estado([equipe('t1', 'Ferrari')]);
    render(<EscuderiasAdmin />);
    fireEvent.click(screen.getByRole('button', { name: 'Carros' }));
    expect(screen.getByText('Nenhum carro nesta escuderia.')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Adicionar' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });

  it('com todos os carros já em equipes avisa que não há carro disponível', () => {
    estado([equipe('t1', 'Ferrari', ['c1']), equipe('t2', 'McLaren', ['c2'])]);
    render(<EscuderiasAdmin />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Carros' })[0] as HTMLElement);
    expect(screen.getByText('Nenhum carro disponível')).toBeTruthy();
  });
});
