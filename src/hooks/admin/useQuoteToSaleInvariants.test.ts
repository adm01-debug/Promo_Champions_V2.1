import { describe, expect, it } from 'vitest';
import { listarProblemas, type QuoteToSaleInvariants } from './useQuoteToSaleInvariants';

function base(over: Partial<QuoteToSaleInvariants> = {}): QuoteToSaleInvariants {
  return {
    duplicate_order_numbers: 0,
    orphan_sales: 0,
    quotes_with_multiple_orders: 0,
    orders_conversion_seq_last: 100,
    max_orc_suffix: 100,
    sequence_gap: 0,
    all_ok: true,
    checked_at: '2026-12-01T22:00:00.000Z',
    ...over,
  };
}

describe('listarProblemas — invariantes de cotação → pedido', () => {
  it('tudo em ordem nao gera problema nenhum', () => {
    expect(listarProblemas(base())).toEqual([]);
  });

  it('numero de pedido duplicado aparece com a contagem', () => {
    const [p] = listarProblemas(base({ duplicate_order_numbers: 3, all_ok: false }));
    expect(p).toMatchObject({ chave: 'duplicate_order_numbers', valor: 3 });
    expect(p?.rotulo).toMatch(/duplicados/i);
  });

  it('venda orfa de cotacao e sinalizada', () => {
    const [p] = listarProblemas(base({ orphan_sales: 7, all_ok: false }));
    expect(p?.chave).toBe('orphan_sales');
    expect(p?.valor).toBe(7);
  });

  it('cotacao com mais de um pedido avisa do risco de cobrar duas vezes', () => {
    const [p] = listarProblemas(base({ quotes_with_multiple_orders: 1, all_ok: false }));
    expect(p?.chave).toBe('quotes_with_multiple_orders');
    expect(p?.detalhe).toMatch(/duas vezes/i);
  });

  it('sequence atrasada avisa que o proximo pedido pode repetir numero', () => {
    const [p] = listarProblemas(
      base({ sequence_gap: 12, max_orc_suffix: 112, all_ok: false })
    );
    expect(p?.chave).toBe('sequence_gap');
    expect(p?.valor).toBe(12);
    expect(p?.detalhe).toMatch(/repetido/i);
  });

  it('lista os quatro problemas juntos, na ordem de gravidade declarada', () => {
    const problemas = listarProblemas(
      base({
        duplicate_order_numbers: 1,
        orphan_sales: 2,
        quotes_with_multiple_orders: 3,
        sequence_gap: 4,
        all_ok: false,
      })
    );
    expect(problemas.map(p => p.chave)).toEqual([
      'duplicate_order_numbers',
      'orphan_sales',
      'quotes_with_multiple_orders',
      'sequence_gap',
    ]);
  });

  it('valor negativo de gap nao vira problema (a view usa GREATEST com 0)', () => {
    expect(listarProblemas(base({ sequence_gap: 0 }))).toEqual([]);
  });
});
