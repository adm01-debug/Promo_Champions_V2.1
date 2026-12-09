import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  historico: {
    data: [] as unknown[],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  },
  lancar: { mutate: vi.fn(), isPending: false },
  admin: true,
}));

vi.mock('@/hooks/products/useProductStockLog', () => ({
  useHistoricoDeEstoque: () => estado.historico,
  useLancarAjusteDeEstoque: () => estado.lancar,
}));
vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ isAdminOrManager: estado.admin }),
}));

import { ProductStockHistoryDialog } from './ProductStockHistoryDialog';

const produto = { id: 'p1', name: 'Caneca', stock_quantity: 5 };
const renderizar = () =>
  render(<ProductStockHistoryDialog product={produto} open onOpenChange={() => {}} />);

describe('ProductStockHistoryDialog', () => {
  beforeAll(() => {
    // Radix Select em jsdom precisa destes métodos de ponteiro/scroll.
    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.setPointerCapture = () => {};
    Element.prototype.releasePointerCapture = () => {};
    Element.prototype.scrollIntoView = () => {};
  });

  beforeEach(() => {
    estado.historico = { data: [], isLoading: false, isError: false, refetch: vi.fn() };
    estado.lancar = { mutate: vi.fn(), isPending: false };
    estado.admin = true;
  });

  it('mostra o histórico com variação e origem', () => {
    estado.historico.data = [
      {
        id: 'log-1',
        origem: 'ajuste',
        variacao: 5,
        quantidade: 5,
        motivo: 'contagem',
        tipo: null,
        criadoEm: '2026-12-02T10:00:00Z',
      },
      {
        id: 'mov-1',
        origem: 'movimentacao',
        variacao: -2,
        quantidade: 2,
        motivo: 'venda',
        tipo: 'exit',
        criadoEm: '2026-12-01T10:00:00Z',
      },
    ];
    renderizar();
    expect(screen.getByText('+5')).toBeTruthy();
    expect(screen.getByText('-2')).toBeTruthy();
    expect(screen.getByText('Movimentação · Saída')).toBeTruthy();
    expect(screen.getByText('contagem')).toBeTruthy();
  });

  it('estado vazio', () => {
    renderizar();
    expect(
      screen.getByText('Nenhum lançamento de estoque para este produto.')
    ).toBeTruthy();
  });

  it('estado de erro com nova tentativa', async () => {
    estado.historico.isError = true;
    renderizar();
    expect(screen.getByText('Não foi possível carregar o histórico.')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(estado.historico.refetch).toHaveBeenCalled();
  });

  it('lança entrada com variação positiva e motivo', async () => {
    const user = userEvent.setup();
    renderizar();
    await user.type(screen.getByLabelText('Quantidade'), '3');
    await user.type(screen.getByLabelText('Motivo'), 'reposição');
    await user.click(screen.getByRole('button', { name: 'Lançar ajuste' }));
    expect(estado.lancar.mutate).toHaveBeenCalledWith(
      { variacao: 3, motivo: 'reposição' },
      expect.any(Object)
    );
  });

  it('bloqueia saída maior que o saldo', async () => {
    const user = userEvent.setup();
    renderizar();
    await user.click(screen.getByLabelText('Tipo'));
    await user.click(await screen.findByRole('option', { name: 'Saída (−)' }));
    await user.type(screen.getByLabelText('Quantidade'), '9');
    await user.type(screen.getByLabelText('Motivo'), 'x');
    expect(screen.getByText(/A saída é maior que o saldo atual/)).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Lançar ajuste' }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('quem não é admin/gestor só lê o histórico', () => {
    estado.admin = false;
    renderizar();
    expect(screen.queryByRole('button', { name: 'Lançar ajuste' })).toBeNull();
  });
});
