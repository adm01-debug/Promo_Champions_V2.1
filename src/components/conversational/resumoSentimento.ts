export interface ResumoSentimentoRow {
  segments_count: number | null;
  avg_score: number | null;
  avg_score_client: number | null;
  avg_score_salesperson: number | null;
  positive_count: number | null;
  negative_count: number | null;
}

export type TomDoSentimento = 'positivo' | 'neutro' | 'negativo' | 'sem_dados';

/** Limiar de |score| (escala -1..1) a partir do qual a média deixa de ser "neutra". */
const LIMIAR_TOM = 0.15;

export function tomDoScore(score: number | null | undefined): TomDoSentimento {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return 'sem_dados';
  }
  const n = Number(score);
  if (n >= LIMIAR_TOM) return 'positivo';
  if (n <= -LIMIAR_TOM) return 'negativo';
  return 'neutro';
}

export const ROTULO_DO_TOM: Record<TomDoSentimento, string> = {
  positivo: 'Positivo',
  neutro: 'Neutro',
  negativo: 'Negativo',
  sem_dados: 'Sem dados',
};

export function formatarScore(score: number | null | undefined): string {
  if (score === null || score === undefined || Number.isNaN(Number(score))) return '—';
  const n = Number(score);
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}`;
}

/** Percentual de janelas positivas/negativas; 0 quando não há janelas. */
export function percentualDeJanelas(parte: number | null, total: number | null): number {
  const t = Number(total ?? 0);
  if (!t) return 0;
  return Math.round((Number(parte ?? 0) / t) * 100);
}
