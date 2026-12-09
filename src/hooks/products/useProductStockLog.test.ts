import { describe, expect, it } from 'vitest';
import { mesclarHistoricoDeEstoque } from './useProductStockLog';

describe('mesclarHistoricoDeEstoque', () => {
  it('junta ajustes e movimentações do mais novo para o mais antigo, com sinal por tipo', () => {
    const r = mesclarHistoricoDeEstoque(
      [
        {
          id: 'l1',
          change_amount: -3,
          reason: 'avaria',
          created_at: '2026-12-02T10:00:00Z',
        },
      ],
      [
        {
          id: 'm1',
          movement_type: 'entry',
          quantity: 10,
          reason: null,
          created_at: '2026-12-03T10:00:00Z',
        },
        {
          id: 'm2',
          movement_type: 'exit',
          quantity: 4,
          reason: 'venda',
          created_at: '2026-12-01T10:00:00Z',
        },
        {
          id: 'm3',
          movement_type: 'adjustment',
          quantity: 7,
          reason: 'contagem',
          created_at: '2026-12-04T10:00:00Z',
        },
      ]
    );
    expect(r.map(e => e.id)).toEqual(['mov-m3', 'mov-m1', 'log-l1', 'mov-m2']);
    expect(r.find(e => e.id === 'mov-m1')?.variacao).toBe(10);
    expect(r.find(e => e.id === 'mov-m2')?.variacao).toBe(-4);
    // ajuste de stock_movements não tem sinal no banco: não se inventa
    expect(r.find(e => e.id === 'mov-m3')).toMatchObject({ variacao: 0, quantidade: 7 });
    expect(r.find(e => e.id === 'log-l1')).toMatchObject({
      origem: 'ajuste',
      variacao: -3,
      quantidade: 3,
    });
  });

  it('sem registros devolve lista vazia', () => {
    expect(mesclarHistoricoDeEstoque([], [])).toEqual([]);
  });
});
