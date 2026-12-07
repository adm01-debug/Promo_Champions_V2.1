import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { GerenciarLigas } from './GerenciarLigas';

const mockCatalogo = vi.fn();
const mockCriar = vi.fn();
const mockAtualizar = vi.fn();
const mockApagar = vi.fn();
const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock('@/hooks/gamification/useLeagues', () => ({
  useLeagueCatalog: () => mockCatalogo(),
}));

vi.mock('@/hooks/gamification/useManageLeagues', () => ({
  useCreateLeague: () => ({ mutate: mockCriar, isPending: false }),
  useUpdateLeague: () => ({ mutate: mockAtualizar, isPending: false }),
  useDeleteLeague: () => ({ mutate: mockApagar, isPending: false }),
}));

vi.mock('sonner', () => ({
  toast: {
    error: (...a: unknown[]) => mockToastError(...a),
    success: (...a: unknown[]) => mockToastSuccess(...a),
  },
}));

const liga = (id: string, name: string, tier: number, member_count = 0) => ({
  id,
  name,
  icon: '🏅',
  tier,
  promotion_slots: 3,
  demotion_slots: 2,
  member_count,
});

const comLigas = (ligas: ReturnType<typeof liga>[]) =>
  mockCatalogo.mockReturnValue({ data: ligas, isLoading: false, isError: false });

describe('GerenciarLigas', () => {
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

  it('sem ligas mostra o estado vazio e permite cadastrar', () => {
    comLigas([]);
    render(<GerenciarLigas />);
    expect(screen.getByText(/Nenhuma liga cadastrada/)).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: /Nova liga/ }) as HTMLButtonElement).disabled
    ).toBe(false);
  });

  it('mostra erro de carregamento', () => {
    mockCatalogo.mockReturnValue({ data: undefined, isLoading: false, isError: true });
    render(<GerenciarLigas />);
    expect(screen.getByText(/Não foi possível carregar as ligas/)).toBeTruthy();
  });

  it('cadastra uma liga com os dados do formulário', () => {
    comLigas([liga('a', 'Bronze', 1)]);
    render(<GerenciarLigas />);

    fireEvent.click(screen.getByRole('button', { name: /Nova liga/ }));
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Prata' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(mockCriar).toHaveBeenCalledTimes(1);
    expect(mockCriar.mock.calls[0]?.[0]).toEqual({
      name: 'Prata',
      icon: '🏅',
      tier: 2,
      promotion_slots: 3,
      demotion_slots: 3,
    });
    act(() => mockCriar.mock.calls[0]?.[1].onSuccess());
    expect(mockToastSuccess).toHaveBeenCalledWith('Liga cadastrada');
  });

  it('não salva formulário inválido e mostra o erro do campo', () => {
    comLigas([]);
    render(<GerenciarLigas />);
    fireEvent.click(screen.getByRole('button', { name: /Nova liga/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(mockCriar).not.toHaveBeenCalled();
    expect(screen.getByText('Informe o nome da liga')).toBeTruthy();
  });

  it('mostra toast com a causa quando o banco recusa', () => {
    comLigas([]);
    render(<GerenciarLigas />);
    fireEvent.click(screen.getByRole('button', { name: /Nova liga/ }));
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Ouro' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    act(() => mockCriar.mock.calls[0]?.[1].onError({ code: '23505' }));
    expect(mockToastError).toHaveBeenCalledWith('Não foi possível salvar a liga', {
      description: 'Já existe uma liga neste nível.',
    });
  });

  it('edita a liga existente mantendo o nível dela', () => {
    comLigas([liga('a', 'Bronze', 1)]);
    render(<GerenciarLigas />);
    fireEvent.click(screen.getByRole('button', { name: 'Editar liga Bronze' }));
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Bronze 2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(mockAtualizar.mock.calls[0]?.[0]).toEqual({
      id: 'a',
      payload: {
        name: 'Bronze 2',
        icon: '🏅',
        tier: 1,
        promotion_slots: 3,
        demotion_slots: 2,
      },
    });
  });

  it('liga com vendedores inscritos não pode ser apagada', () => {
    comLigas([liga('a', 'Bronze', 1, 4), liga('b', 'Prata', 2, 0)]);
    render(<GerenciarLigas />);
    expect(
      (screen.getByRole('button', { name: 'Apagar liga Bronze' }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Apagar liga Prata' }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
  });

  it('apaga liga vazia só depois de confirmar', () => {
    comLigas([liga('b', 'Prata', 2, 0)]);
    render(<GerenciarLigas />);
    fireEvent.click(screen.getByRole('button', { name: 'Apagar liga Prata' }));
    expect(mockApagar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(mockApagar.mock.calls[0]?.[0]).toBe('b');
  });

  it('com os cinco níveis ocupados não oferece nova liga', () => {
    comLigas([1, 2, 3, 4, 5].map(t => liga(`l${t}`, `L${t}`, t)));
    render(<GerenciarLigas />);
    expect(
      (screen.getByRole('button', { name: /Nova liga/ }) as HTMLButtonElement).disabled
    ).toBe(true);
  });
});
