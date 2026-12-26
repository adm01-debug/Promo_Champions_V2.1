import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Consulta = { data: unknown; isLoading: boolean; error: unknown };

const estado = vi.hoisted(() => ({
  regioes: { data: [], isLoading: false, error: null } as Consulta,
  pais: { data: undefined, isLoading: false, error: null } as Consulta,
  codigos: [] as unknown[],
}));

vi.mock('@/hooks/security/useAdminSeguranca', () => ({
  useRegioesBloqueadas: () => estado.regioes,
  useConsultaPais: (c: unknown) => {
    estado.codigos.push(c);
    return estado.pais;
  },
}));

import { BloqueioPaisPanel } from './BloqueioPaisPanel';

beforeEach(() => {
  estado.regioes = { data: [], isLoading: false, error: null };
  estado.pais = { data: undefined, isLoading: false, error: null };
  estado.codigos = [];
});

describe('BloqueioPaisPanel', () => {
  it('lista os países cadastrados', () => {
    estado.regioes = {
      data: [{ country_code: 'RU', country_name: 'Rússia', reason: 'Fraude' }],
      isLoading: false,
      error: null,
    };
    render(<BloqueioPaisPanel />);
    expect(screen.getByText('Rússia')).toBeInTheDocument();
    expect(screen.getByText('Fraude')).toBeInTheDocument();
  });

  it('avisa quando nenhum país está cadastrado', () => {
    render(<BloqueioPaisPanel />);
    expect(screen.getByText('Nenhum país cadastrado.')).toBeInTheDocument();
  });

  it('mostra erro ao ler a lista', () => {
    estado.regioes = { data: undefined, isLoading: false, error: new Error('x') };
    render(<BloqueioPaisPanel />);
    expect(screen.getByText(/Falha ao ler os países cadastrados/)).toBeInTheDocument();
  });

  it('diz que é só cadastro e que nada é bloqueado', () => {
    render(<BloqueioPaisPanel />);
    expect(screen.getByText(/Somente cadastro/)).toHaveTextContent(/nada é bloqueado/);
  });

  it('recusa código inválido', async () => {
    const user = userEvent.setup();
    render(<BloqueioPaisPanel />);
    await user.type(screen.getByLabelText('Código do país'), '1');
    await user.click(screen.getByRole('button', { name: 'Consultar' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/2 letras/);
  });

  it('consulta o código normalizado e mostra o resultado', async () => {
    const user = userEvent.setup();
    estado.pais = {
      data: { codigo: 'RU', bloqueado: true },
      isLoading: false,
      error: null,
    };
    render(<BloqueioPaisPanel />);
    await user.type(screen.getByLabelText('Código do país'), 'ru');
    await user.click(screen.getByRole('button', { name: 'Consultar' }));
    expect(estado.codigos.at(-1)).toBe('RU');
    expect(screen.getByTestId('resultado-pais')).toHaveTextContent(/RU:\s*No cadastro/);
  });
});
