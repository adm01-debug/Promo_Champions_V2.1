import { describe, it, expect } from 'vitest';
import { buildWhitespaceAnalysis } from './useFilteredCS360Data';
import type { CS360Order } from './useCustomerSuccess360';

function pedido(over: Partial<CS360Order>): CS360Order {
  return {
    id: crypto.randomUUID(),
    user_id: null,
    client_id: null,
    quote_id: null,
    account_id: null,
    client_name: null,
    order_number: 'PED-1',
    status: 'confirmed',
    total: 1000,
    created_at: '2026-12-01T10:00:00Z',
    cancellation_reason: null,
    categories: [],
    ...over,
  };
}

const contas = [
  { id: 'a1', name: 'Alfa' },
  { id: 'a2', name: 'Beta' },
];

describe('buildWhitespaceAnalysis (F0083)', () => {
  it('marca como lacuna a categoria do catalogo que a conta nunca comprou', () => {
    const r = buildWhitespaceAnalysis(
      [pedido({ account_id: 'a1', total: 500, categories: ['brindes'] })],
      contas,
      ['brindes', 'vestuario']
    );
    const alfa = r.rows.find(x => x.accountId === 'a1')!;
    const beta = r.rows.find(x => x.accountId === 'a2')!;
    expect(alfa.bought).toEqual(['brindes']);
    expect(alfa.gaps).toEqual(['vestuario']);
    expect(beta.bought).toEqual([]);
    expect(beta.gaps).toEqual(['brindes', 'vestuario']);
    expect(r.categories).toEqual(['brindes', 'vestuario']);
  });

  it('ordena pela receita na mesa: conta sem compra fica a frente', () => {
    const r = buildWhitespaceAnalysis(
      [
        pedido({ account_id: 'a1', total: 500, categories: ['brindes'] }),
        pedido({ account_id: 'a1', total: 500, categories: ['brindes'] }),
      ],
      contas,
      ['brindes', 'vestuario']
    );
    // Alfa: ticket 500 x 1 lacuna = 500. Beta: ticket medio geral 500 x 2 = 1000.
    expect(r.rows[0]?.accountId).toBe('a2');
    expect(r.rows[0]?.missingRevenue).toBe(1000);
    expect(r.rows[1]?.missingRevenue).toBe(500);
  });

  it('ignora pedido sem conta e soma receita do periodo', () => {
    const r = buildWhitespaceAnalysis(
      [
        pedido({ account_id: null, total: 999, categories: ['brindes'] }),
        pedido({ account_id: 'a1', total: 300, categories: [] }),
      ],
      contas,
      ['brindes']
    );
    expect(r.purchasedOrderCount).toBe(2);
    const alfa = r.rows.find(x => x.accountId === 'a1')!;
    expect(alfa.revenue).toBe(300);
    expect(alfa.gaps).toEqual(['brindes']);
  });

  it('categoria vista em pedido entra na matriz mesmo fora do catalogo', () => {
    const r = buildWhitespaceAnalysis(
      [pedido({ account_id: 'a1', categories: ['servico'] })],
      contas,
      ['brindes']
    );
    expect(r.categories).toEqual(['brindes', 'servico']);
  });

  it('sem contas cadastradas usa as contas que apareceram nos pedidos', () => {
    const r = buildWhitespaceAnalysis(
      [pedido({ account_id: 'a9', client_name: 'Gama', categories: ['brindes'] })],
      [],
      ['brindes']
    );
    expect(r.matrix).toHaveLength(1);
    expect(r.matrix[0]?.accountName).toBe('Gama');
  });
});
