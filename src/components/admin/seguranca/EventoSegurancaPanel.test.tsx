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
  registrar: { mutate: vi.fn(), isPending: false },
}));

vi.mock('@/hooks/security/useAdminSeguranca', () => ({
  useRegistrarEventoSeguranca: () => estado.registrar,
}));

vi.mock('@/components/security/SecurityEventsPanel', () => ({
  SecurityEventsPanel: () => <div>lista-de-eventos</div>,
}));

import { EventoSegurancaPanel } from './EventoSegurancaPanel';

beforeEach(() => {
  estado.registrar = { mutate: vi.fn(), isPending: false };
});

describe('EventoSegurancaPanel', () => {
  it('mostra a lista de eventos ao lado do formulário', () => {
    render(<EventoSegurancaPanel />);
    expect(screen.getByText('lista-de-eventos')).toBeInTheDocument();
  });

  it('valida os campos antes de enviar', async () => {
    const user = userEvent.setup();
    render(<EventoSegurancaPanel />);
    await user.click(screen.getByRole('button', { name: 'Registrar evento' }));
    expect(screen.getByText('Informe o tipo do evento.')).toBeInTheDocument();
    expect(screen.getByText('Escolha a severidade.')).toBeInTheDocument();
    expect(screen.getByText('Descreva o evento.')).toBeInTheDocument();
    expect(estado.registrar.mutate).not.toHaveBeenCalled();
  });

  it('envia o evento normalizado', async () => {
    const user = userEvent.setup();
    render(<EventoSegurancaPanel />);
    await user.type(screen.getByLabelText('Tipo do evento'), ' aparelho_perdido ');
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'Alta' }));
    await user.type(screen.getByLabelText('Descrição'), 'Notebook do comercial perdido');
    await user.click(screen.getByRole('button', { name: 'Registrar evento' }));
    expect(estado.registrar.mutate).toHaveBeenCalledWith(
      {
        tipo: 'aparelho_perdido',
        severidade: 'high',
        descricao: 'Notebook do comercial perdido',
      },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    );
  });

  it('desabilita o botão enquanto registra', () => {
    estado.registrar = { mutate: vi.fn(), isPending: true };
    render(<EventoSegurancaPanel />);
    expect(screen.getByRole('button', { name: 'Registrando…' })).toBeDisabled();
  });
});
