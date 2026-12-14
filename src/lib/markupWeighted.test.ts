import { describe, expect, it } from 'vitest';
import {
  aggregateMarkupValue,
  summarizeMarkup,
  summarizeMarkupFromRevenue,
  weightedMarkupPct,
} from '@/lib/markupHelpers';
import { aggregateMarkupOverview } from '@/lib/bi/markupOverviewHelpers';
import {
  buildKpis,
  buildMarkupRanking,
  type SaleRow,
} from '@/hooks/reports/salesReportHelpers';

/**
 * Etapa 073 — markup agregado é receita sobre custo, não média de percentuais.
 * Os casos usam a assimetria da spec: uma venda pequena com markup alto e uma venda
 * grande com markup baixo. A média aritmética diz 154%; a conta real diz ~8,3%.
 */
const pequena = { amount: 200, markup_pct: 300 };
const grande = { amount: 200000, markup_pct: 8 };

describe('weightedMarkupPct', () => {
  it('pondera pela receita em vez de média aritmética dos percentuais', () => {
    const aritmetica = (300 + 8) / 2;
    const ponderado = weightedMarkupPct([pequena, grande]);

    expect(aritmetica).toBe(154);
    expect(ponderado).not.toBeCloseTo(aritmetica, 0);
    // 200/4 + 200000/1.08 = 50 + 185185,19 -> receita 200200 sobre custo 185235,19
    expect(ponderado).toBeCloseTo(8.08, 1);
  });

  it('devolve null quando nenhuma linha tem valor ou custo utilizável', () => {
    expect(weightedMarkupPct([])).toBeNull();
    expect(weightedMarkupPct([{ amount: null, markup_pct: 40 }])).toBeNull();
    expect(weightedMarkupPct([{ amount: 100, markup_pct: -100 }])).toBeNull();
  });

  it('soma as duas vendas do mesmo vendedor como a receita dele pede', () => {
    // vendedor com uma venda grande e uma pequena: o agregado puxa para a venda grande
    expect(weightedMarkupPct([grande, pequena])).toBeCloseTo(8.08, 1);
  });
});

describe('aggregateMarkupValue', () => {
  it('calcula receita sobre custo', () => {
    expect(aggregateMarkupValue(1080, 1000)).toBe(8);
  });

  it('recusa custo zero ou não finito', () => {
    expect(aggregateMarkupValue(1000, 0)).toBeNull();
    expect(aggregateMarkupValue(Number.NaN, 1000)).toBeNull();
  });
});

describe('summarizeMarkupFromRevenue', () => {
  it('mantém contagem e mediana e troca só o average', () => {
    const rows = [pequena, grande, { amount: 300, markup_pct: null }];
    const aritmetico = summarizeMarkup(rows.map(r => r.markup_pct));
    const ponderado = summarizeMarkupFromRevenue(rows);

    expect(ponderado.total).toBe(aritmetico.total);
    expect(ponderado.withCost).toBe(aritmetico.withCost);
    expect(ponderado.median).toBe(aritmetico.median);
    expect(ponderado.average).toBeCloseTo(8.08, 1);
    expect(ponderado.average).not.toBeCloseTo(aritmetico.average as number, 0);
  });

  it('cai na média aritmética quando o payload não traz o valor', () => {
    const rows = [{ markup_pct: 300 }, { markup_pct: 8 }];
    expect(summarizeMarkupFromRevenue(rows).average).toBe(154);
  });
});

describe('aggregateMarkupOverview', () => {
  const names = new Map([
    ['ana', 'Ana'],
    ['bruno', 'Bruno'],
  ]);

  it('pondera o markup de cada vendedor pela receita dele', () => {
    const { sellers, summary } = aggregateMarkupOverview(
      [
        { salesperson_id: 'ana', markup_pct: 300, amount: 200 },
        { salesperson_id: 'ana', markup_pct: 8, amount: 200000 },
        { salesperson_id: 'bruno', markup_pct: 50, amount: 1000 },
      ],
      names
    );

    const ana = sellers.find(s => s.salespersonId === 'ana');
    const bruno = sellers.find(s => s.salespersonId === 'bruno');

    expect(ana?.average).toBeCloseTo(8.08, 1);
    expect(bruno?.average).toBe(50);
    // ranking ordena pelo número ponderado: Bruno (50%) fica à frente da Ana (8%)
    expect(sellers[0]?.salespersonId).toBe('bruno');
    expect(summary.average).toBeCloseTo(
      weightedMarkupPct([
        { amount: 200, markup_pct: 300 },
        { amount: 200000, markup_pct: 8 },
        { amount: 1000, markup_pct: 50 },
      ]) as number,
      1
    );
  });
});

describe('relatório de vendas', () => {
  const sale = (over: Partial<SaleRow>): SaleRow => ({
    id: Math.random().toString(36),
    amount: 0,
    status: 'completed',
    created_at: new Date().toISOString(),
    client_name: 'Cliente',
    product_name: 'Produto',
    salesperson_id: 'ana',
    ...over,
  });

  it('KPI de markup é receita sobre custo, não média de percentuais', () => {
    // total_cost vem da venda (relatorio le a coluna); a conta usa receita sobre custo real.
    const comCusto = (r: { amount: number; markup_pct: number }) =>
      sale({ ...r, total_cost: r.amount / (1 + r.markup_pct / 100) });
    const kpis = buildKpis([
      comCusto(pequena),
      comCusto(grande),
      sale({ markup_pct: null }),
    ]);

    expect(kpis.markupSample).toBe(2);
    expect(kpis.avgMarkup).toBeCloseTo(8.08, 1);
    expect(kpis.avgMarkup).not.toBeCloseTo(154, 0);
  });

  it('ranking de rentabilidade ordena pelo markup ponderado', () => {
    const salespeople = [
      { id: 'ana', name: 'Ana' },
      { id: 'bruno', name: 'Bruno' },
    ];
    const ranking = buildMarkupRanking(
      [
        sale({ salesperson_id: 'ana', ...pequena, total_cost: 50 }),
        sale({ salesperson_id: 'ana', ...grande, total_cost: 200000 / 1.08 }),
        sale({
          salesperson_id: 'bruno',
          amount: 1000,
          markup_pct: 50,
          total_cost: 1000 / 1.5,
        }),
      ],
      salespeople
    );

    expect(ranking[0]?.salespersonId).toBe('bruno');
    expect(ranking[1]?.avgMarkup).toBeCloseTo(8.08, 1);
  });
});
