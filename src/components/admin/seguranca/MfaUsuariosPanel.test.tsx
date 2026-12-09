import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  consulta: { data: undefined, isLoading: false, error: null } as {
    data: unknown;
    isLoading: boolean;
    error: unknown;
  },
  paginas: [] as number[],
}));

vi.mock('@/hooks/security/useAdminSeguranca', () => ({
  TAMANHO_PAGINA_MFA: 25,
  useStatusMfaUsuarios: (pagina: number) => {
    estado.paginas.push(pagina);
    return estado.consulta;
  },
}));

import { MfaUsuariosPanel } from './MfaUsuariosPanel';

beforeEach(() => {
  estado.consulta = { data: undefined, isLoading: false, error: null };
  estado.paginas = [];
});

describe('MfaUsuariosPanel', () => {
  it('mostra o status de 2º fator de cada usuário', () => {
    estado.consulta = {
      data: {
        total: 3,
        usuarios: [
          { id: '1', nome: 'Ana', email: 'ana@x.com', ativo: true, mfa: true },
          { id: '2', nome: 'Bia', email: null, ativo: false, mfa: false },
          { id: '3', nome: 'Caio', email: 'c@x.com', ativo: true, mfa: null },
        ],
      },
      isLoading: false,
      error: null,
    };
    render(<MfaUsuariosPanel />);
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Ativo')).toBeInTheDocument();
    expect(screen.getByText('Sem 2º fator')).toBeInTheDocument();
    expect(screen.getByText('Não consultado')).toBeInTheDocument();
    expect(screen.getByText('Inativa')).toBeInTheDocument();
  });

  it('pagina quando há mais de uma página', async () => {
    const user = userEvent.setup();
    estado.consulta = {
      data: {
        total: 60,
        usuarios: [{ id: '1', nome: 'Ana', email: 'a@x.com', ativo: true, mfa: true }],
      },
      isLoading: false,
      error: null,
    };
    render(<MfaUsuariosPanel />);
    expect(screen.getByText(/Página 1 de 3/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(estado.paginas.at(-1)).toBe(1);
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeEnabled();
  });

  it('avisa quando não há usuários', () => {
    estado.consulta = { data: { total: 0, usuarios: [] }, isLoading: false, error: null };
    render(<MfaUsuariosPanel />);
    expect(screen.getByText('Nenhum usuário com login encontrado.')).toBeInTheDocument();
  });

  it('mostra erro de leitura', () => {
    estado.consulta = { data: undefined, isLoading: false, error: new Error('x') };
    render(<MfaUsuariosPanel />);
    expect(screen.getByText(/Falha ao ler os usuários/)).toBeInTheDocument();
  });
});
