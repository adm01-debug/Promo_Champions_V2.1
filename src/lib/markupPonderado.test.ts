import { describe, it, expect } from 'vitest';
import { aggregateMarkupPct, summarizeMarkup } from './markupHelpers';

/**
 * Etapa 073 (A-138): o markup do período tem de vir dos totais
 * (margem total / custo total), não da média aritmética dos percentuais.
 */
describe('aggregateMarkupPct', () => {
  it('pondera pelo custo: venda pequena a 300% não domina venda grande a 8%', () => {
    // R$ 100 de custo a 300% pesa o mesmo que R$ 200.000 a 8% na média simples (154%).
    const rows = [
      { markup_pct: 300, total_cost: 100 },
      { markup_pct: 8, total_cost: 200000 },
    ];
    // margem = 300 + 16.000 = 16.300 sobre custo 200.100
    expect(aggregateMarkupPct(rows)).toBeCloseTo(8.15, 2);
  });

  it('custo ausente em todas as linhas → cai para a média simples', () => {
    expect(aggregateMarkupPct([{ markup_pct: 20 }, { markup_pct: 40 }])).toBe(30);
  });

  it('custo conhecido em parte das linhas → usa apenas as linhas com custo', () => {
    const rows = [
      { markup_pct: 50, total_cost: 100 },
      { markup_pct: 0, total_cost: 100 },
      { markup_pct: 999, total_cost: null },
    ];
    expect(aggregateMarkupPct(rows)).toBe(25);
  });

  it('ignora markup nulo e custo zero/negativo', () => {
    const rows = [
      { markup_pct: null, total_cost: 500 },
      { markup_pct: 40, total_cost: 0 },
      { markup_pct: 40, total_cost: -10 },
    ];
    // sem linha com custo > 0, só os percentuais válidos (40)
    expect(aggregateMarkupPct(rows)).toBe(40);
  });

  it('lista vazia ou sem percentual válido → null', () => {
    expect(aggregateMarkupPct([])).toBeNull();
    expect(aggregateMarkupPct([{ markup_pct: Number.NaN }])).toBeNull();
  });

  it('preserva prejuízo agregado', () => {
    const rows = [
      { markup_pct: -20, total_cost: 100 },
      { markup_pct: -10, total_cost: 300 },
    ];
    expect(aggregateMarkupPct(rows)).toBe(-12.5);
  });
});

describe('MarkupSummary.weightedAverage', () => {
  it('summarizeMarkup não pondera (só percentuais) — ponderado é do agregador', () => {
    expect(summarizeMarkup([10, 20]).weightedAverage).toBeNull();
  });
});
