import { describe, expect, it } from 'vitest';
import { apenasVendasGanhas, somaValor } from './client360Ganhas';

/**
 * O defeito que estes casos travam: `useClient360` somava TODA linha de
 * `sales` do cliente no LTV, no ticket médio e no número de pedidos — lead,
 * proposta, proposta perdida e pedido cancelado incluídos. Medido no banco em
 * 01/12/2026: 407 das 957 linhas não são venda ganha, R$ 2.269.274,56 de
 * R$ 6.007.118,40 era valor nunca vendido.
 */
const registros = [
  { status: 'won', amount: 1000 },
  { status: 'closed', amount: 500 }, // alias do sync Bitrix24, 86 vendas assim
  { status: 'completed', amount: 250 }, // entrada manual
  { status: 'lost', amount: 9000 },
  { status: 'cancelled', amount: 8000 },
  { status: 'pending', amount: 7000 },
  { status: 'lead', amount: 6000 },
  { status: 'proposal', amount: 5000 },
];

describe('apenasVendasGanhas', () => {
  it('mantém os três status de venda ganha, inclusive closed', () => {
    const ganhas = apenasVendasGanhas(registros);
    expect(ganhas.map(r => r.status)).toEqual(['won', 'closed', 'completed']);
  });

  it('descarta perdida, cancelada e tudo que ainda está em aberto', () => {
    const ganhas = apenasVendasGanhas(registros);
    const descartados = ['lost', 'cancelled', 'pending', 'lead', 'proposal'];
    for (const status of descartados) {
      expect(ganhas.some(r => r.status === status)).toBe(false);
    }
  });

  it('não soma no LTV o valor de proposta perdida nem de pedido cancelado', () => {
    // Sem o filtro, a soma daria 36.750 — os 1.750 vendidos mais 35.000 que
    // nunca foram vendidos.
    expect(somaValor(apenasVendasGanhas(registros))).toBe(1750);
    expect(somaValor(registros)).toBe(36750);
  });

  it('status ausente ou nulo não conta como venda ganha', () => {
    expect(apenasVendasGanhas([{ amount: 100 }, { status: null, amount: 200 }])).toEqual(
      []
    );
  });

  it('somaValor tolera amount nulo e string (a coluna é numeric)', () => {
    expect(somaValor([{ amount: null }, { amount: '10.50' }, { amount: 2 }])).toBe(12.5);
  });
});
