import {
  aggregateMarkupPct,
  summarizeMarkup,
  summarizeMarkupFromRevenue,
  weightedMarkupPct,
  type MarkupSummary,
  formatMarkupPct,
} from '@/lib/markupHelpers';
import { buildCsv } from '@/lib/csv';

/** Linha bruta vinda da view `sales_with_markup`. */
export interface MarkupSaleRow {
  salesperson_id: string | null;
  markup_pct: number | null;
  /** Custo total da venda; mascarado (null) para vendedor. */
  total_cost?: number | null;
  /** Valor da venda; fallback da ponderacao quando o custo nao esta visivel. */
  amount?: number | null;
}

export interface MarkupSellerRow {
  salespersonId: string;
  name: string;
  average: number | null;
  criticalCount: number;
  total: number;
}

export interface MarkupOverview {
  summary: MarkupSummary;
  sellers: MarkupSellerRow[];
}

/** Limite de markup considerado crítico (espelha classifyMarkup). */
export const CRITICAL_MARKUP_THRESHOLD = 20;

/**
 * Agrega vendas por vendedor calculando markup médio e nº de vendas críticas.
 * Vendas sem `salesperson_id` são ignoradas no ranking, mas contam no resumo geral.
 */
/**
 * Markup agregado de um conjunto de linhas, nesta ordem de preferencia:
 * 1) custo real (`total_cost`) quando alguma linha o traz ? o unico numero que soma
 *    margem sobre custo de verdade (etapa 073);
 * 2) ponderacao pela receita, derivando o custo de `amount`/`markup_pct`;
 * 3) media simples, quando nao ha nem custo nem valor.
 */
function aggregateRowMarkup(rows: ReadonlyArray<MarkupSaleRow>): number | null {
  const hasVisibleCost = rows.some(r => Number(r.total_cost ?? 0) > 0);
  if (hasVisibleCost) return aggregateMarkupPct(rows);
  return weightedMarkupPct(rows) ?? aggregateMarkupPct(rows);
}

export function aggregateMarkupOverview(
  rows: ReadonlyArray<MarkupSaleRow>,
  nameById: ReadonlyMap<string, string>
): MarkupOverview {
  const summary: MarkupSummary = {
    ...summarizeMarkup(rows.map(r => r.markup_pct)),
    // `average` e o numero exibido: custo real quando visivel; senao ponderacao por receita.
    average: aggregateRowMarkup(rows) ?? summarizeMarkupFromRevenue(rows).average,
    // Markup do período vem dos totais, não da média das vendas (A-138/etapa 073).
    weightedAverage: aggregateMarkupPct(rows),
  };

  const values = new Map<string, MarkupSaleRow[]>();
  const totals = new Map<string, number>();
  const criticals = new Map<string, number>();

  for (const row of rows) {
    const id = row.salesperson_id;
    if (!id) continue;
    totals.set(id, (totals.get(id) ?? 0) + 1);
    const pct = row.markup_pct;
    if (typeof pct === 'number' && !Number.isNaN(pct)) {
      const list = values.get(id) ?? [];
      list.push(row);
      values.set(id, list);
      if (pct < CRITICAL_MARKUP_THRESHOLD) {
        criticals.set(id, (criticals.get(id) ?? 0) + 1);
      }
    }
  }

  const sellers: MarkupSellerRow[] = [...totals.entries()]
    .map(([id, total]) => {
      const list = values.get(id) ?? [];
      const average = aggregateRowMarkup(list);
      return {
        salespersonId: id,
        name: nameById.get(id) ?? 'Sem vendedor',
        average,
        criticalCount: criticals.get(id) ?? 0,
        total,
      };
    })
    .sort((a, b) => {
      const av = a.average ?? -Infinity;
      const bv = b.average ?? -Infinity;
      if (av !== bv) return bv - av;
      return a.name.localeCompare(b.name, 'pt-BR');
    });

  return { summary, sellers };
}

/** CSV de rentabilidade por vendedor (pt-BR, ';', BOM). */
export function buildMarkupSellersCsv(sellers: ReadonlyArray<MarkupSellerRow>): string {
  return buildCsv(
    [...sellers],
    [
      { header: 'Vendedor', value: r => r.name },
      { header: 'Markup sobre a receita', value: r => formatMarkupPct(r.average) },
      { header: 'Vendas', value: r => r.total },
      { header: 'Vendas críticas (<20%)', value: r => r.criticalCount },
    ]
  );
}
