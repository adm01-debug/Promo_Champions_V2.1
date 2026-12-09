import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Consulta = { data: unknown; isLoading: boolean; error: unknown };

const estado = vi.hoisted(() => ({
  legado: { data: undefined, isLoading: false, error: null } as Consulta,
  desativar: { mutate: vi.fn(), isPending: false },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' } }),
}));

vi.mock('@/hooks/security/useLegacy2FA', () => ({
  useLegacy2FA: () => estado.legado,
  useDesativarLegacy2FA: () => estado.desativar,
}));

import { Legacy2FACard } from './Legacy2FACard';

const ATIVO = {
  existe: true,
  ativo: true,
  criadoEm: '2026-01-05T00:00:00.000Z',
  atualizadoEm: null,
  codigosDisponiveis: 4,
  falhasRecentes: 1,
};

beforeEach(() => {
  estado.legado = { data: ATIVO, isLoading: false, error: null };
  estado.desativar = { mutate: vi.fn(), isPending: false };
});

describe('Legacy2FACard', () => {
  it('mostra o estado do 2FA antigo só com contagens', () => {
    render(<Legacy2FACard />);
    expect(screen.getByText('2FA antigo (descontinuado)')).toBeInTheDocument();
    expect(screen.getByText('Ainda ativo')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText(/nunca são exibidos/)).toBeInTheDocument();
  });

  it('desativa só depois da confirmação', async () => {
    const user = userEvent.setup();
    render(<Legacy2FACard />);
    await user.click(screen.getByRole('button', { name: /Desativar 2FA antigo/ }));
    expect(estado.desativar.mutate).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Desativar' }));
    expect(estado.desativar.mutate).toHaveBeenCalledTimes(1);
  });

  it('não oferece desativar quando já está tudo desligado', () => {
    estado.legado = {
      data: { ...ATIVO, ativo: false, codigosDisponiveis: 0 },
      isLoading: false,
      error: null,
    };
    render(<Legacy2FACard />);
    expect(screen.getByText('Desativado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Desativar 2FA antigo/ })).toBeNull();
  });

  it('não aparece para quem nunca teve 2FA antigo', () => {
    estado.legado = {
      data: { ...ATIVO, existe: false, ativo: false },
      isLoading: false,
      error: null,
    };
    const { container } = render(<Legacy2FACard />);
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra carregando e erro', () => {
    estado.legado = { data: undefined, isLoading: true, error: null };
    const { rerender } = render(<Legacy2FACard />);
    expect(screen.getByLabelText('Carregando 2FA antigo')).toBeInTheDocument();
    estado.legado = { data: undefined, isLoading: false, error: new Error('x') };
    rerender(<Legacy2FACard />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Não foi possível ler o estado/);
  });
});
