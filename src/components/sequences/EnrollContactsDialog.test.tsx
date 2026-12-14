import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sanitizeSearch } from '@/hooks/sequences/useEnrollableContacts';

const mutate = vi.fn();
const contatos = vi.fn();

vi.mock('@/hooks/sequences/useEnrollContacts', () => ({
  useEnrollContacts: () => ({ mutate, isPending: false }),
}));

vi.mock('@/hooks/sequences/useEnrollableContacts', async importOriginal => ({
  ...(await importOriginal<typeof import('@/hooks/sequences/useEnrollableContacts')>()),
  useEnrollableContacts: (...args: unknown[]) => contatos(...args),
}));

import { EnrollContactsDialog } from './EnrollContactsDialog';

beforeEach(() => {
  mutate.mockReset();
  contatos.mockReset();
});

describe('sanitizeSearch', () => {
  it('tira os caracteres que quebram o filtro .or() do PostgREST', () => {
    expect(sanitizeSearch(' Acme, (SP)*% ')).toBe('Acme   SP');
    expect(sanitizeSearch('maria@x.com')).toBe('maria@x.com');
  });
});

describe('EnrollContactsDialog', () => {
  it('envia os contatos marcados para a função sequence-enroll', () => {
    contatos.mockReturnValue({
      data: [
        { id: 'c1', type: 'client', name: 'Acme', detail: 'acme@x.com' },
        { id: 'c2', type: 'client', name: 'Beta', detail: null },
      ],
      isLoading: false,
      isError: false,
    });
    render(<EnrollContactsDialog open onOpenChange={() => {}} sequenceId="seq-1" />);

    const enviar = screen.getByRole('button', { name: 'Inscrever' });
    expect(enviar).toBeDisabled();

    fireEvent.click(screen.getByText('Acme'));
    expect(screen.getByText('1 selecionado(s)')).toBeInTheDocument();
    fireEvent.click(enviar);

    expect(mutate).toHaveBeenCalledWith(
      { sequence_id: 'seq-1', contacts: [{ contact_id: 'c1', contact_type: 'client' }] },
      expect.anything()
    );
  });

  it('mostra estado vazio e de erro', () => {
    contatos.mockReturnValue({ data: [], isLoading: false, isError: false });
    const { rerender } = render(
      <EnrollContactsDialog open onOpenChange={() => {}} sequenceId="seq-1" />
    );
    expect(screen.getByText('Nenhum cliente encontrado')).toBeInTheDocument();

    contatos.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('RLS'),
    });
    rerender(<EnrollContactsDialog open onOpenChange={() => {}} sequenceId="seq-1" />);
    expect(
      screen.getByText(/Não foi possível carregar os contatos: RLS/)
    ).toBeInTheDocument();
  });
});
