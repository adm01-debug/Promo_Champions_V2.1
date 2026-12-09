import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  consulta: { data: undefined, isLoading: false, error: null } as {
    data: unknown;
    isLoading: boolean;
    error: unknown;
  },
  parametros: [] as unknown[],
}));

vi.mock('@/hooks/security/useAdminSeguranca', () => ({
  useConsultaEmail: (p: unknown) => {
    estado.parametros.push(p);
    return estado.consulta;
  },
}));

import { ConsultaEmailCard } from './ConsultaEmailCard';

beforeEach(() => {
  estado.consulta = { data: undefined, isLoading: false, error: null };
  estado.parametros = [];
});

describe('ConsultaEmailCard', () => {
  it('recusa e-mail inválido sem consultar', async () => {
    const user = userEvent.setup();
    render(<ConsultaEmailCard />);
    await user.type(screen.getByLabelText('E-mail'), 'sem-arroba');
    await user.click(screen.getByRole('button', { name: 'Consultar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Informe um e-mail válido.');
    expect(estado.parametros.every(p => p === null)).toBe(true);
  });

  it('consulta com e-mail normalizado e mostra os números', async () => {
    const user = userEvent.setup();
    estado.consulta = {
      data: {
        email: 'ana@x.com',
        janelaMinutos: 15,
        falhasPorEmailOuIp: 8,
        falhasPorEmail: 6,
        resets24h: 3,
        resetPendente: true,
      },
      isLoading: false,
      error: null,
    };
    render(<ConsultaEmailCard />);
    await user.type(screen.getByLabelText('E-mail'), ' Ana@X.com ');
    await user.click(screen.getByRole('button', { name: 'Consultar' }));
    expect(estado.parametros.at(-1)).toEqual({
      email: 'ana@x.com',
      ip: undefined,
      janelaMinutos: 15,
    });
    expect(screen.getByText('Acima do limiar')).toBeInTheDocument();
    expect(screen.getByText('Sim')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('mostra erro da consulta', async () => {
    const user = userEvent.setup();
    estado.consulta = { data: undefined, isLoading: false, error: new Error('x') };
    render(<ConsultaEmailCard />);
    await user.type(screen.getByLabelText('E-mail'), 'a@x.com');
    await user.click(screen.getByRole('button', { name: 'Consultar' }));
    expect(screen.getByText(/Falha ao consultar o e-mail/)).toBeInTheDocument();
  });
});
