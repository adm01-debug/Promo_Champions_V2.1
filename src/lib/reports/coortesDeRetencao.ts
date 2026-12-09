/**
 * Retenção por cohort (retorno de public.compute_cohort_retention) e
 * configuração das análises salvas (public.cohort_analyses). Módulo puro.
 */

export const TIPOS_DE_PERIODO = ['week', 'month', 'quarter'] as const;
export type TipoDePeriodo = (typeof TIPOS_DE_PERIODO)[number];

export const ROTULO_DO_PERIODO: Record<TipoDePeriodo, string> = {
  week: 'Semana',
  month: 'Mês',
  quarter: 'Trimestre',
};

/**
 * A função compute_cohort_retention ignora cohort_field/metric_field: o cohort
 * é sempre a data da primeira venda concluída do cliente e a métrica é a
 * contagem de clientes ativos. Os dois campos ficam gravados como descritor.
 */
export const CAMPO_DO_COHORT = 'first_completed_sale';
export const CAMPO_DA_METRICA = 'active_customers';

export const PERIODOS_MIN = 1;
export const PERIODOS_MAX = 36;
export const PERIODOS_PADRAO = 12;

export interface AnaliseDeCohort {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  cohort_field: string;
  metric_field: string;
  period_type: string;
  config: unknown;
  created_at: string;
  updated_at: string;
}

export interface EntradaDeAnalise {
  name: string;
  description: string;
  period_type: TipoDePeriodo;
  periods: number;
}

export function validarAnalise(entrada: EntradaDeAnalise): string[] {
  const erros: string[] = [];
  if (entrada.name.trim().length < 3)
    erros.push('Dê um nome à análise (mínimo 3 caracteres).');
  if (!TIPOS_DE_PERIODO.includes(entrada.period_type))
    erros.push('Escolha o tipo de período.');
  if (
    !Number.isInteger(entrada.periods) ||
    entrada.periods < PERIODOS_MIN ||
    entrada.periods > PERIODOS_MAX
  ) {
    erros.push(`Janela de ${PERIODOS_MIN} a ${PERIODOS_MAX} períodos.`);
  }
  return erros;
}

export function payloadDaAnalise(entrada: EntradaDeAnalise, ownerId: string) {
  const descricao = entrada.description.trim();
  return {
    owner_id: ownerId,
    name: entrada.name.trim(),
    description: descricao === '' ? null : descricao,
    cohort_field: CAMPO_DO_COHORT,
    metric_field: CAMPO_DA_METRICA,
    period_type: entrada.period_type,
    config: { periods: entrada.periods },
  };
}

export function periodosDaAnalise(analise: Pick<AnaliseDeCohort, 'config'>): number {
  const cfg = analise.config as { periods?: unknown } | null;
  const n = Number(cfg?.periods);
  return Number.isInteger(n) && n >= PERIODOS_MIN && n <= PERIODOS_MAX
    ? n
    : PERIODOS_PADRAO;
}

export interface LinhaDeRetencao {
  cohort_period: string;
  period_offset: number;
  customers: number;
  retention_pct: number | null;
}

export interface LinhaDoCohort {
  cohort_period: string;
  /** Clientes no período 0 (tamanho do cohort). */
  tamanho: number;
  /** Índice = period_offset; `null` quando não há dado para o período. */
  retencao: Array<number | null>;
}

/**
 * Pivota as linhas do RPC em uma matriz cohort × período. Mantém a ordem do
 * cohort mais novo primeiro (como o RPC devolve) e preenche lacunas com null.
 */
export function montarMatrizDeRetencao(linhas: LinhaDeRetencao[]): {
  cohorts: LinhaDoCohort[];
  maxOffset: number;
} {
  const porCohort = new Map<string, LinhaDoCohort>();
  let maxOffset = 0;
  for (const l of linhas) {
    const offset = Math.max(0, Math.trunc(Number(l.period_offset)));
    maxOffset = Math.max(maxOffset, offset);
    const atual = porCohort.get(l.cohort_period) ?? {
      cohort_period: l.cohort_period,
      tamanho: 0,
      retencao: [],
    };
    atual.retencao[offset] = l.retention_pct === null ? null : Number(l.retention_pct);
    if (offset === 0) atual.tamanho = Number(l.customers);
    porCohort.set(l.cohort_period, atual);
  }
  const cohorts = [...porCohort.values()].map(c => ({
    ...c,
    retencao: Array.from({ length: maxOffset + 1 }, (_, i) => c.retencao[i] ?? null),
  }));
  return { cohorts, maxOffset };
}

export function corDaRetencao(pct: number | null): string {
  if (pct === null) return 'bg-muted/30 text-muted-foreground';
  if (pct >= 60) return 'bg-success/30 text-foreground';
  if (pct >= 30) return 'bg-warning/30 text-foreground';
  return 'bg-destructive/20 text-foreground';
}
