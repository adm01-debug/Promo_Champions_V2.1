import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { InviteUserDialog } from './InviteUserDialog';

const mutate = vi.fn();
const reset = vi.fn();

vi.mock('@/hooks/admin/useInviteUser', () => ({
  useInviteUser: () => ({ mutate, reset, isPending: false }),
}));

/**
 * O convite é o substituto do autocadastro público do Supabase (etapa 001).
 * Se o formulário mandar e-mail vazio ou papel errado, o admin fecha o
 * cadastro e ninguém entra no sistema.
 */
function abrirDialogo() {
  render(<InviteUserDialog />);
  fireEvent.click(screen.getByRole('button', { name: /convidar/i }));
}

describe('InviteUserDialog', () => {
  it('só libera o envio com e-mail válido', () => {
    abrirDialogo();

    const enviar = screen.getByRole('button', { name: /enviar convite/i });
    expect(enviar).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: 'sem-arroba' },
    });
    expect(screen.getByText(/informe um e-mail válido/i)).toBeInTheDocument();
    expect(enviar).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: 'vendedor@empresa.com.br' },
    });
    expect(enviar).not.toBeDisabled();
  });

  it('envia e-mail, nome e papel escolhidos', () => {
    mutate.mockClear();
    abrirDialogo();

    fireEvent.change(screen.getByLabelText(/e-mail/i), {
      target: { value: ' vendedor@empresa.com.br ' },
    });
    fireEvent.change(screen.getByLabelText(/nome \(opcional\)/i), {
      target: { value: 'Ana Souza' },
    });
    fireEvent.change(screen.getByLabelText(/papel/i), { target: { value: 'manager' } });
    fireEvent.click(screen.getByRole('button', { name: /enviar convite/i }));

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0][0]).toEqual({
      email: 'vendedor@empresa.com.br',
      fullName: 'Ana Souza',
      role: 'manager',
    });
  });
});
