import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  consulta: { data: undefined, isLoading: false, error: null } as {
    data: unknown;
    isLoading: boolean;
    error: unknown;
  },
  politicas: [] as unknown[],
}));

vi.mock('@/hooks/security/useAdminSeguranca', () => ({
  useFalhasDeLogin: (politica: unknown) => {
    estado.politicas.push(politica);
    return estado.consulta;
  },
}));

import { FalhasDeLoginPanel } from './FalhasDeLoginPanel';

beforeEach(() => {
  estado.consulta = { data: undefined, isLoading: false, error: null };
  estado.politicas = [];
});

describe('FalhasDeLoginPanel', () => {
  it('lista e-mails com falhas e a situação pela política', () => {
    estado.consulta = {
      data: {
        truncado: false,
        linhas: [
          {
            email: 'alvo@x.com',
            falhas: 5,
            restantes: 0,
            bloqueado: true,
            nivel: 'bloqueado',
            ultimaFalha: '2026-12-09T12:00:00.000Z',
            ips: 2,
          },
          {
            email: 'quase@x.com',
            falhas: 3,
            restantes: 2,
            bloqueado: false,
            nivel: 'atencao',
            ultimaFalha: null,
            ips: 1,
          },
        ],
      },
      isLoading: false,
      error: null,
    };
    render(<FalhasDeLoginPanel />);
    expect(screen.getByText('alvo@x.com')).toBeInTheDocument();
    expect(screen.getByText('5 de 5')).toBeInTheDocument();
    expect(screen.getByText('Bloqueado')).toBeInTheDocument();
    expect(screen.getByText('Atenção')).toBeInTheDocument();
  });

  it('avisa quando não há falha na janela', () => {
    estado.consulta = {
      data: { linhas: [], truncado: false },
      isLoading: false,
      error: null,
    };
    render(<FalhasDeLoginPanel />);
    expect(
      screen.getByText(/Nenhuma falha de login nos últimos 15 minutos/)
    ).toBeInTheDocument();
  });

  it('mostra erro de leitura', () => {
    estado.consulta = { data: undefined, isLoading: false, error: new Error('rls') };
    render(<FalhasDeLoginPanel />);
    expect(screen.getByText(/Falha ao ler as tentativas de login/)).toBeInTheDocument();
  });

  it('mostra carregando', () => {
    estado.consulta = { data: undefined, isLoading: true, error: null };
    render(<FalhasDeLoginPanel />);
    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
  });

  it('recusa política inválida e aplica a válida', async () => {
    const user = userEvent.setup();
    estado.consulta = {
      data: { linhas: [], truncado: false },
      isLoading: false,
      error: null,
    };
    render(<FalhasDeLoginPanel />);

    await user.clear(screen.getByLabelText('Limiar (falhas)'));
    await user.type(screen.getByLabelText('Limiar (falhas)'), '0');
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/limiar/i);

    await user.clear(screen.getByLabelText('Limiar (falhas)'));
    await user.type(screen.getByLabelText('Limiar (falhas)'), '3');
    await user.clear(screen.getByLabelText('Janela (minutos)'));
    await user.type(screen.getByLabelText('Janela (minutos)'), '30');
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(estado.politicas.at(-1)).toEqual({ limiar: 3, janelaMinutos: 30 });
  });
});
