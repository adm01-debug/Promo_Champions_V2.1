import { formatBRL as __formatBRL } from '@/lib/money';
/**
 * Helpers para markup (margem sobre custo).
 *
 * markup_pct = ((amount - total_cost) / total_cost) * 100
 * margin_amount = amount - total_cost
 *
 * Regras de exibição:
 *   >= 40%   → excelente (success)
 *   20 – 40% → saudável (warning)
 *   <  20%   → crítico  (destructive)
 *   sem custo → neutro   (muted)
 */

export type MarkupTier = 'excellent' | 'healthy' | 'critical' | 'unknown';

interface MarkupInfo {
  tier: MarkupTier;
  label: string;
  className: string;
  value: number | null;
}

const TIER_STYLES: Record<MarkupTier, { label: string; className: string }> = {
  excellent: {
    label: 'Excelente',
    className: 'bg-success/15 text-success border-success/30',
  },
  healthy: {
    label: 'Saudável',
    className: 'bg-warning/15 text-warning border-warning/30',
  },
  critical: {
    label: 'Crítico',
    className: 'bg-destructive/15 text-destructive border-destructive/30',
  },
  unknown: {
    label: 'Sem custo',
    className: 'bg-muted text-muted-foreground border-border',
  },
};

/**
 * Classifica um markup_pct pré-calculado (vindo do banco).
 * Aceita null/undefined/NaN, retornando "unknown".
 */
export function classifyMarkup(markupPct: number | null | undefined): MarkupInfo {
  if (markupPct === null || markupPct === undefined || Number.isNaN(markupPct)) {
    return { tier: 'unknown', ...TIER_STYLES.unknown, value: null };
  }

  let tier: MarkupTier;
  if (markupPct >= 40) tier = 'excellent';
  else if (markupPct >= 20) tier = 'healthy';
  else tier = 'critical';

  return { tier, ...TIER_STYLES[tier], value: markupPct };
}

/**
 * Calcula markup a partir de amount + total_cost.
 * Espelha a coluna gerada do Postgres (arredondada em 2 casas).
 * total_cost <= 0 ou nulo → retorna null (evita divisão por zero).
 */
export function computeMarkupPct(
  amount: number | null | undefined,
  totalCost: number | null | undefined
): number | null {
  if (amount === null || amount === undefined) return null;
  if (totalCost === null || totalCost === undefined) return null;
  if (totalCost <= 0) return null;
  const raw = ((amount - totalCost) / totalCost) * 100;
  return Math.round(raw * 100) / 100;
}

export function computeMarginAmount(
  amount: number | null | undefined,
  totalCost: number | null | undefined
): number | null {
  if (amount === null || amount === undefined) return null;
  if (totalCost === null || totalCost === undefined) return null;
  return Math.round((amount - totalCost) * 100) / 100;
}

/**
 * Formata percentual em pt-BR com sufixo "%".
 */
export function formatMarkupPct(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function formatBRL(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return __formatBRL(value, { decimals: 2 });
}

export const COST_SOURCE_LABELS: Record<string, string> = {
  promo_gifts: 'Promo Gifts',
  manual: 'Manual',
  product_default: 'Padrão do produto',
};

export const MARKUP_TIER_LABELS: Record<MarkupTier, string> = {
  excellent: 'Excelente (≥ 40%)',
  healthy: 'Saudável (20–40%)',
  critical: 'Crítico (< 20%)',
  unknown: 'Sem custo',
};

export interface MarkupSummary {
  /** Média aritmética dos markups conhecidos (null se nenhum). */
  average: number | null;
  /**
   * Markup agregado: margem total sobre custo total (etapa 073 / A-138).
   * `null` quando o custo não está visível ou não há venda com custo.
   * É este número que representa "o markup do período" — `average` é média por venda.
   */
  weightedAverage: number | null;
  /** Mediana dos markups conhecidos (null se nenhum). */
  median: number | null;
  /** Quantidade de itens por faixa. */
  counts: Record<MarkupTier, number>;
  /** Total de itens avaliados. */
  total: number;
  /** Itens com markup calculável. */
  withCost: number;
}

/**
 * Agrega uma lista de markups (percentuais) em métricas de rentabilidade.
 * Valores null/undefined/NaN contam como "unknown" e não entram na média/mediana.
 */
export function summarizeMarkup(
  values: ReadonlyArray<number | null | undefined>
): MarkupSummary {
  const counts: Record<MarkupTier, number> = {
    excellent: 0,
    healthy: 0,
    critical: 0,
    unknown: 0,
  };
  const known: number[] = [];

  for (const value of values) {
    const { tier } = classifyMarkup(value);
    counts[tier] += 1;
    if (tier !== 'unknown' && typeof value === 'number') known.push(value);
  }

  let average: number | null = null;
  let median: number | null = null;

  if (known.length > 0) {
    const sum = known.reduce((acc, v) => acc + v, 0);
    average = Math.round((sum / known.length) * 100) / 100;

    const sorted = [...known].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const raw =
      sorted.length % 2 === 0
        ? ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2
        : (sorted[mid] as number);
    median = Math.round(raw * 100) / 100;
  }

  return {
    average,
    weightedAverage: null,
    median,
    counts,
    total: values.length,
    withCost: known.length,
  };
}

/** Linha mínima para ponderar markup: o percentual e o custo que o gerou. */
export interface MarkupWeightRow {
  markup_pct?: number | null;
  total_cost?: number | null;
}

/**
 * Markup agregado de um conjunto de vendas: margem total sobre custo total.
 *
 * A média aritmética de percentuais pesa igual uma venda de R$ 200 a 300% e uma
 * de R$ 200.000 a 8% — o indicador do período tem de vir dos totais (A-138).
 * Sem custo visível (papel de vendedor), cai para a média simples dos percentuais,
 * que é a única informação disponível nesse caso.
 */
export function aggregateMarkupPct(rows: ReadonlyArray<MarkupWeightRow>): number | null {
  const pcts: number[] = [];
  let cost = 0;
  let margin = 0;
  let weightedRows = 0;

  for (const row of rows) {
    const pct = row.markup_pct;
    if (pct === null || pct === undefined || !Number.isFinite(Number(pct))) continue;
    const numeric = Number(pct);
    pcts.push(numeric);

    const rowCost = Number(row.total_cost ?? 0);
    if (Number.isFinite(rowCost) && rowCost > 0) {
      cost += rowCost;
      margin += (numeric / 100) * rowCost;
      weightedRows += 1;
    }
  }

  if (weightedRows > 0 && cost > 0) {
    return Math.round((margin / cost) * 100 * 100) / 100;
  }
  if (pcts.length === 0) return null;
  return Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 100) / 100;
}

/**
 * Markup agregado do período: receita sobre custo, e não a média dos percentuais.
 *
 * A média aritmética de percentuais trata igual uma venda de R$ 200 a 300% e uma de
 * R$ 200.000 a 8% — o número final não representa nenhuma das duas. Somando receita e
 * custo, cada real pesa o quanto pesa de verdade.
 *
 * Base: só vendas com custo conhecido (as que `summarizeMarkup` conta em `withCost`).
 */
export function aggregateMarkupValue(
  revenueKnownCost: number,
  costKnownCost: number
): number | null {
  if (!Number.isFinite(revenueKnownCost) || !Number.isFinite(costKnownCost)) return null;
  if (costKnownCost <= 0) return null;
  const raw = ((revenueKnownCost - costKnownCost) / costKnownCost) * 100;
  return Math.round(raw * 100) / 100;
}


/** Linha mínima para ponderar markup: valor da venda e o percentual já calculado. */
export interface MarkupRevenueRow {
  amount?: number | null;
  markup_pct?: number | null;
}

/**
 * Markup ponderado pela receita de um conjunto de vendas.
 *
 * Deriva o custo de cada linha a partir de `amount` e `markup_pct`
 * (custo = valor / (1 + markup/100)), então soma receita e custo. Serve onde só o
 * percentual está disponível — a view `sales_with_markup` já entrega os dois campos.
 *
 * Linhas sem valor, sem percentual, com valor <= 0 ou com markup <= -100% são ignoradas:
 * elas não têm custo positivo e não podem entrar na conta.
 */
export function weightedMarkupPct(rows: ReadonlyArray<MarkupRevenueRow>): number | null {
  let revenue = 0;
  let cost = 0;
  let sample = 0;

  for (const row of rows) {
    const amount = Number(row.amount ?? NaN);
    const pct = Number(row.markup_pct ?? NaN);
    if (!Number.isFinite(amount) || !Number.isFinite(pct)) continue;
    if (amount <= 0 || pct <= -100) continue;

    const rowCost = amount / (1 + pct / 100);
    if (!Number.isFinite(rowCost) || rowCost <= 0) continue;

    revenue += amount;
    cost += rowCost;
    sample += 1;
  }

  if (sample === 0) return null;
  return aggregateMarkupValue(revenue, cost);
}
/**
 * Resumo de markup com o total ponderado pela receita.
 *
 * Contagens, mediana e amostra continuam vindo de `summarizeMarkup`; só o `average`
 * passa a ser receita sobre custo. Quando nenhuma linha traz o valor da venda, devolve
 * o resumo aritmético — é o que dá para afirmar com os dados disponíveis.
 */
export function summarizeMarkupFromRevenue(
  rows: ReadonlyArray<MarkupRevenueRow>
): MarkupSummary {
  const base = summarizeMarkup(rows.map(r => r.markup_pct));
  const weighted = weightedMarkupPct(rows);
  return weighted === null ? base : { ...base, average: weighted };
}
