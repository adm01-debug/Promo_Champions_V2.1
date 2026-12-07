import type { Deal } from '@/hooks/usePipeline';

/** Mapeia a probabilidade do servidor para o formato que o board consome. */
export const mapProbabilities = (
  raw:
    | Record<string, { probability: number; source: 'servidor' | 'estimativa' }>
    | null
    | undefined
) => {
  if (!raw) return undefined;
  const mapped: Record<
    string,
    { probability: number; factors: string[]; source: 'servidor' | 'estimativa' }
  > = {};
  for (const [id, prob] of Object.entries(raw)) {
    mapped[id] = { probability: prob.probability, factors: [], source: prob.source };
  }
  return mapped;
};

export interface LeadScoreRow {
  id: string;
  score: number;
  category: string;
  factors: object;
}

/** Mapeia o resultado da edge de scoring para o formato do board. */
export const mapLeadScores = (rows: LeadScoreRow[] | null | undefined) => {
  if (!rows || !Array.isArray(rows)) return undefined;
  const mapped: Record<
    string,
    { score: number; category: 'hot' | 'warm' | 'cold'; factors: string[] }
  > = {};
  for (const lead of rows) {
    mapped[lead.id] = {
      score: lead.score,
      category: lead.category.toLowerCase() as 'hot' | 'warm' | 'cold',
      factors: Object.entries(lead.factors).map(([k, v]) => `${k}: ${v}`),
    };
  }
  return mapped;
};

export type LeadScoreMap = NonNullable<ReturnType<typeof mapLeadScores>>;

/** Forecast ponderado: valor de cada etapa × probabilidade, com o simulador. */
export const weightedForecast = (
  stages: { id: string; probability: number }[],
  dealsByStage: Record<string, Deal[]> | undefined,
  ticketSimulation: number
) =>
  stages.reduce((sum, stage) => {
    const stageValue =
      (dealsByStage?.[stage.id]?.reduce((s, d) => s + d.amount, 0) || 0) *
      (1 + ticketSimulation / 100);
    return sum + stageValue * (stage.probability / 100);
  }, 0);

/** Taxa de conversão da etapa para a seguinte, exibida no cabeçalho da coluna. */
export const calcularConversao = (
  stages: { id: string }[],
  dealsByStage: Record<string, Deal[]> | undefined,
  index: number
) => {
  const atual = dealsByStage?.[stages[index]?.id ?? '']?.length || 0;
  const nextStage = stages[index + 1];
  const proxima = nextStage ? dealsByStage?.[nextStage.id]?.length || 0 : 0;
  if (atual === 0) return 0;
  return Math.round((proxima / (atual + proxima)) * 100);
};
