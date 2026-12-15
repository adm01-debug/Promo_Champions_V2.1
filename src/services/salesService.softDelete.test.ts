/**
 * Contrato do soft delete de venda (F0043): a linha nunca e apagada de fato.
 * `deleted_at` sai das telas (a view sales_with_markup filtra), `deleted_by` e
 * `delete_reason` alimentam a Lixeira, e a guarda `deleted_at IS NULL` impede
 * apagar duas vezes / sobrescrever o motivo original.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const updateMock = vi.fn();
const eqMock = vi.fn();
const isMock = vi.fn();
const selectMock = vi.fn();
const fromMock = vi.fn();
const getUserMock = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
    auth: { getUser: (...args: unknown[]) => getUserMock(...args) },
  },
}));

import { salesService } from './salesService';

function chainCom(resultado: { data: unknown; error: unknown }) {
  const terminal = { data: resultado.data, error: resultado.error };
  selectMock.mockResolvedValue(terminal);
  const chain = {
    update: updateMock.mockReturnValue({
      eq: eqMock.mockReturnValue({
        is: isMock.mockReturnValue({ select: selectMock }),
      }),
    }),
  };
  fromMock.mockReturnValue(chain);
  return chain;
}

beforeEach(() => {
  vi.clearAllMocks();
  getUserMock.mockResolvedValue({ data: { user: { id: 'user-1' } } });
});

describe('salesService.softDeleteSale', () => {
  it('grava deleted_at, deleted_by e o motivo normalizado', async () => {
    chainCom({ data: [{ id: 'sale-1' }], error: null });

    const id = await salesService.softDeleteSale('sale-1', '  duplicidade  ');

    expect(id).toBe('sale-1');
    expect(fromMock).toHaveBeenCalledWith('sales');
    const patch = (updateMock.mock.calls[0]?.[0] ?? {}) as Record<string, unknown>;
    expect(patch.deleted_by).toBe('user-1');
    expect(patch.delete_reason).toBe('duplicidade');
    expect(typeof patch.deleted_at).toBe('string');
    expect(new Date(patch.deleted_at as string).toString()).not.toBe('Invalid Date');
    expect(eqMock).toHaveBeenCalledWith('id', 'sale-1');
    expect(isMock).toHaveBeenCalledWith('deleted_at', null);
  });

  it('motivo vazio vira null em vez de string em branco', async () => {
    chainCom({ data: [{ id: 'sale-1' }], error: null });

    await salesService.softDeleteSale('sale-1', '   ');

    expect(
      (updateMock.mock.calls[0]?.[0] as Record<string, unknown>).delete_reason
    ).toBeNull();
  });

  it('lança quando nenhuma linha foi alterada (sem permissão ou já apagada)', async () => {
    chainCom({ data: [], error: null });

    await expect(salesService.softDeleteSale('sale-1')).rejects.toThrow(
      'Sem permissão para excluir esta venda.'
    );
  });

  it('propaga o erro do banco sem mascarar', async () => {
    chainCom({ data: null, error: { message: 'rls denied' } });

    await expect(salesService.softDeleteSale('sale-1')).rejects.toMatchObject({
      message: 'rls denied',
    });
  });
});
