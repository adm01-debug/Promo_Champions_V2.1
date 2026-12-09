import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Radix Select depende de APIs de ponteiro que o jsdom não implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const estado = vi.hoisted(() => ({
  acoes: { data: [], isLoading: false, error: null } as {
    data: unknown;
    isLoading: boolean;
    error: unknown;
  },
  simular: {
    mutate: vi.fn(),
    isPending: false,
    data: undefined as unknown,
  },
}));

vi.mock('@/hooks/security/useAdminSeguranca', () => ({
  useAcoesRateLimit: () => estado.acoes,
  useSimularRateLimit: () => estado.simular,
}));

import { SimuladorRateLimitCard } from './SimuladorRateLimitCard';

beforeEach(() => {
  estado.acoes = {
    data: [{ action: 'login', max_requests: 5, window_seconds: 60 }],
    isLoading: false,
    error: null,
  };
  estado.simular = { mutate: vi.fn(), isPending: false, data: undefined };
});

describe('SimuladorRateLimitCard', () => {
  it('exige ação e identificador', async () => {
    const user = userEvent.setup();
    render(<SimuladorRateLimitCard />);
    await user.click(screen.getByRole('button', { name: 'Simular' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Escolha a ação/);
    expect(estado.simular.mutate).not.toHaveBeenCalled();
  });

  it('simula com a ação escolhida', async () => {
    const user = userEvent.setup();
    render(<SimuladorRateLimitCard />);
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: /login \(5\/60s\)/ }));
    await user.type(screen.getByLabelText('Identificador'), ' a@x.com ');
    await user.click(screen.getByRole('button', { name: 'Simular' }));
    expect(estado.simular.mutate).toHaveBeenCalledWith({
      acao: 'login',
      identificador: 'a@x.com',
    });
  });

  it('mostra o resultado da simulação', () => {
    estado.simular.data = {
      allowed: false,
      remaining: 0,
      reset_at: '2026-12-09T13:00:00Z',
    };
    render(<SimuladorRateLimitCard />);
    expect(screen.getByText('Barrado')).toBeInTheDocument();
    expect(screen.getByText(/Restantes na janela: 0/)).toBeInTheDocument();
  });

  it('avisa quando não há regra ativa', () => {
    estado.acoes = { data: [], isLoading: false, error: null };
    render(<SimuladorRateLimitCard />);
    expect(screen.getByText(/Nenhuma ação com rate limit ativo/)).toBeInTheDocument();
  });

  it('mostra erro ao ler as ações', () => {
    estado.acoes = { data: undefined, isLoading: false, error: new Error('x') };
    render(<SimuladorRateLimitCard />);
    expect(screen.getByRole('alert')).toHaveTextContent(/Falha ao ler as ações/);
  });
});
