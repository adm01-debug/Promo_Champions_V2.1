export type ScorecardHealth = 'poor' | 'fair' | 'good' | 'excellent';

export interface CoachingScorecard {
  id: string;
  recording_id: string;
  salesperson_id: string | null;
  overall_score: number;
  /** `null` = dimensão não analisada nesta call. Nunca 0 por ausência de dado. */
  talk_score: number | null;
  question_score: number | null;
  objection_score: number | null;
  sentiment_score: number | null;
  moments_score: number | null;
  health: ScorecardHealth;
  top_strengths: Array<{ key: string; label: string; score: number }>;
  top_gaps: Array<{ key: string; label: string; score: number }>;
  recommendations: Array<{ category: string; tip: string; priority: number }>;
  factors: Record<string, unknown>;
  calculated_at: string;
}

export interface SalespersonAggregate {
  id: string;
  salesperson_id: string;
  period_start: string;
  period_end: string;
  calls_analyzed: number;
  /** `null` = nenhuma call do período teve essa dimensão medida. */
  avg_overall: number | null;
  avg_talk: number | null;
  avg_questions: number | null;
  avg_objections: number | null;
  avg_sentiment: number | null;
  trend_direction: 'up' | 'flat' | 'down';
  /** `null` = falta um dos dois períodos para comparar. */
  trend_delta: number | null;
  top_recurring_gap: string | null;
  last_calculated_at: string;
}

export const DIMENSION_LABELS: Record<string, string> = {
  talk: 'Talk & Pace',
  questions: 'Perguntas',
  objections: 'Objeções',
  sentiment: 'Sentimento',
  moments: 'Momentos',
};

export const HEALTH_LABELS: Record<ScorecardHealth, string> = {
  poor: 'Crítico',
  fair: 'Regular',
  good: 'Bom',
  excellent: 'Excelente',
};

export function healthHsl(h: ScorecardHealth): string {
  return {
    poor: 'hsl(var(--destructive))',
    fair: 'hsl(var(--warning))',
    good: 'hsl(var(--info))',
    excellent: 'hsl(var(--success, var(--primary)))',
  }[h];
}

export function healthBadgeVariant(
  h: ScorecardHealth
): 'destructive' | 'warning' | 'info' | 'high' {
  return (
    { poor: 'destructive', fair: 'warning', good: 'info', excellent: 'high' } as const
  )[h];
}

export function classifyHealth(score: number): ScorecardHealth {
  if (score >= 80) return 'excellent';
  if (score >= 60) return 'good';
  if (score >= 40) return 'fair';
  return 'poor';
}

export const DIMENSOES_DO_SCORECARD = [
  'talk',
  'questions',
  'objections',
  'sentiment',
  'moments',
] as const;

export interface CoberturaDoScorecard {
  medidas: string[];
  naoMedidas: string[];
  /** Fração do peso original coberta pelas dimensões medidas (0 a 1). */
  cobertura: number | null;
}

/**
 * Lê de `factors` quais dimensões entraram na nota. A edge function
 * `aggregate-coaching-scorecard` grava isso desde a migration
 * 20261202041500; scorecard calculado antes dela não tem o campo, e aí a
 * cobertura é desconhecida (`null`) — não se assume que foi medido tudo.
 */
export function coberturaDoScorecard(
  factors: Record<string, unknown> | null | undefined
): CoberturaDoScorecard {
  const medidas = Array.isArray(factors?.dimensoes_medidas)
    ? (factors.dimensoes_medidas as unknown[]).filter(
        (d): d is string => typeof d === 'string'
      )
    : [];
  const naoMedidas = Array.isArray(factors?.dimensoes_nao_medidas)
    ? (factors.dimensoes_nao_medidas as unknown[]).filter(
        (d): d is string => typeof d === 'string'
      )
    : [];
  const bruta = factors?.cobertura_do_peso;
  return {
    medidas,
    naoMedidas,
    cobertura: typeof bruta === 'number' && Number.isFinite(bruta) ? bruta : null,
  };
}

/**
 * Frase que diz em cima de quanto a nota foi calculada. Sem isso o dono lê 61
 * como "desempenho 61", sem saber que metade das dimensões não foi medida.
 */
export function textoDaCobertura(c: CoberturaDoScorecard): string | null {
  const total = DIMENSOES_DO_SCORECARD.length;
  if (c.medidas.length === 0) {
    return c.cobertura === null ? null : 'Nenhuma dimensão medida';
  }
  if (c.medidas.length === total) return `Nota sobre as ${total} dimensões`;
  const faltando = c.naoMedidas.map(d => DIMENSION_LABELS[d] ?? d).join(', ');
  return `Nota sobre ${c.medidas.length} de ${total} dimensões — sem análise de: ${faltando}`;
}
