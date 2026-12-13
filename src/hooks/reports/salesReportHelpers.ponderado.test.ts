import { describe, it, expect } from 'vitest';
import {
  buildKpis,
  buildMarkupRanking,
  buildMarkupSeries,
  type SaleRow,
} from './salesReportHelpers';
import { buildSale } from '@/test/factories';

/**
 * Etapa 073 (A-138): KPIs, ranking e série de markup ponderam pela receita/custo.
 */
const sale = (
  id: string,
  salesperson_id: string | null,
  markup_pct: number | null,
  total_cost: number | null,
  amount: number
): SaleRow =>
  buildSale({
    id,
    amount,
    status: 'completed',
    created_at: '2026-07-20T10:00:00',
    client_name: 'C',
    product_name: 'P',
    salesperson_id,
    markup_pct,
    total_cost,
  });

const people = [
  { id: 'p1', name: 'Ana' },
  { id: 'p2', name: 'Bruno' },
];

describe('buildKpis markup ponderado', () => {
  it('markup do período = margem total sobre custo total', () => {
    const kpis = buildKpis([
      sale('1', 'p1', 300, 100, 400),
      sale('2', 'p1', 8, 200000, 216000),
    ]);
    expect(kpis.markupSample).toBe(2);
    expect(kpis.avgMarkup).toBeCloseTo(8.15, 2);
    // média simples daria 154% — valor errado que este teste impede de voltar
    expect(kpis.avgMarkup).toBeLessThan(9);
  });

  it('sem custo visível (vendedor) mantém a média simples', () => {
    const kpis = buildKpis([
      sale('1', 'p1', 20, null, 400),
      sale('2', 'p1', 40, null, 400),
    ]);
    expect(kpis.avgMarkup).toBe(30);
  });
});

describe('buildMarkupRanking ponderado', () => {
  it('pondera por vendedor e ordena pelo markup sobre a receita', () => {
    const rows = buildMarkupRanking(
      [
        sale('1', 'p1', 300, 100, 400),
        sale('2', 'p1', 8, 200000, 216000),
        sale('3', 'p2', 50, 2000, 3000),
      ],
      people
    );
    expect(rows.map(r => r.name)).toEqual(['Bruno', 'Ana']);
    expect(rows[1].avgMarkup).toBeCloseTo(8.15, 2);
    expect(rows[1].sample).toBe(2);
    expect(rows[0].avgMarkup).toBe(50);
    expect(rows[1].revenue).toBe(216400);
  });
});

describe('buildMarkupSeries ponderado', () => {
  it('cada bucket usa margem/custo do próprio bucket', () => {
    const series = buildMarkupSeries(
      [sale('1', 'p1', 300, 100, 400), sale('2', 'p1', 8, 200000, 216000)],
      'weekly',
      new Date('2026-07-20T00:00:00'),
      new Date('2026-07-20T23:59:59')
    );
    expect(series).toHaveLength(1);
    expect(series[0].sample).toBe(2);
    expect(series[0].value).toBeCloseTo(8.15, 2);
  });
});
