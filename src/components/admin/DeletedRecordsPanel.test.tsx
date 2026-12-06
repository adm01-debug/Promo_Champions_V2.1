import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DeletedRecordsPanel } from './DeletedRecordsPanel';

// Radix Select depende de APIs de ponteiro que o jsdom nao implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const lista: { data: unknown; isLoading: boolean; error: unknown } = {
  data: [],
  isLoading: false,
  error: null,
};
const restaurarMutate = vi.fn();
const tabelasPedidas: string[] = [];

vi.mock('@/hooks/admin/useDeletedRecords', async () => {
  const real = await vi.importActual<typeof import('@/hooks/admin/useDeletedRecords')>(
    '@/hooks/admin/useDeletedRecords'
  );
  return {
    ...real,
    useDeletedRecords: (tabela: string) => {
      tabelasPedidas.push(tabela);
      return lista;
    },
    useRestoreDeletedRecord: () => ({ mutate: restaurarMutate, isPending: false }),
  };
});

describe('DeletedRecordsPanel', () => {
  it('avisa quando a lixeira da tabela está vazia', () => {
    lista.data = [];
    lista.error = null;

    render(<DeletedRecordsPanel />);

    expect(screen.getByText(/Nenhum registro apagado em Clientes/i)).toBeInTheDocument();
    expect(screen.getByText('0 na lixeira')).toBeInTheDocument();
  });

  it('mostra o rótulo, quem apagou e o motivo, e restaura pelo id', async () => {
    lista.data = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        deleted_at: '2026-12-01T10:00:00.000Z',
        deleted_by_email: 'gestor@promo.com',
        delete_reason: 'duplicado',
        label: 'Cliente Alfa',
      },
    ];
    lista.error = null;
    restaurarMutate.mockClear();

    render(<DeletedRecordsPanel />);

    expect(screen.getByText('Cliente Alfa')).toBeInTheDocument();
    expect(screen.getByText('gestor@promo.com')).toBeInTheDocument();
    expect(screen.getByText('duplicado')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /restaurar/i }));
    expect(restaurarMutate).toHaveBeenCalledWith({
      tableName: 'clients',
      recordId: '11111111-1111-1111-1111-111111111111',
    });
  });

  it('cai para o id curto quando a RLS esconde o nome do registro', () => {
    lista.data = [
      {
        id: 'abcdef12-3456-7890-abcd-ef1234567890',
        deleted_at: '2026-12-01T10:00:00.000Z',
        deleted_by_email: null,
        delete_reason: null,
        label: null,
      },
    ];
    lista.error = null;

    render(<DeletedRecordsPanel />);

    expect(screen.getByText('abcdef12')).toBeInTheDocument();
    expect(screen.getByText('Sistema')).toBeInTheDocument();
  });

  it('troca a tabela consultada pelo seletor', async () => {
    lista.data = [];
    lista.error = null;
    tabelasPedidas.length = 0;

    render(<DeletedRecordsPanel />);
    await userEvent.click(screen.getByRole('combobox', { name: /tipo de registro/i }));
    await userEvent.click(screen.getByRole('option', { name: 'Fornecedores' }));

    expect(tabelasPedidas.at(-1)).toBe('suppliers');
  });

  it('mostra o erro de carregamento', () => {
    lista.error = new Error('permission denied');

    render(<DeletedRecordsPanel />);

    expect(screen.getByText(/permission denied/)).toBeInTheDocument();
    lista.error = null;
  });
});
