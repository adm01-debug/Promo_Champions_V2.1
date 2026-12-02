/**
 * Pontuação do scorecard de coaching de call.
 *
 * POR QUE ISSO EXISTE
 *
 * O cálculo anterior (index.ts, antes desta mudança) inventava nota quando a
 * análise não existia:
 *
 * ```ts
 * const question_score  = qRes.data   ? Number(qRes.data.quality_score  ?? 0) : 50;
 * const objection_score = objRes.data ? Number(objRes.data.handling_score ?? 0) : 60;
 * ```
 *
 * Esses dois pesam `0.25 + 0.25` = **metade da nota final**. Uma call sem
 * análise de perguntas e de objeções recebia 55 de 100 nessas duas dimensões e
 * a tela mostrava isso como desempenho do vendedor — com o radial, o rótulo de
 * saúde e a média de 30 dias calculada em cima. O mesmo valia para o talk score
 * (caía em 50 quando não havia métrica) e para o sentimento (caía em 55,
 * tratando ausência de dado como "neutro").
 *
 * Regra nova: **dimensão sem medição é `null`, não um número.** A nota final sai
 * só das dimensões medidas, com os pesos renormalizados, e o scorecard registra
 * quais foram medidas e quanto do peso total isso cobre. Se nada foi medido,
 * não existe nota — a function recusa em vez de gravar um número inventado.
 *
 * Módulo puro (sem Deno, sem Supabase): o index.ts chama `Deno.serve` no
 * carregamento, então importá-lo num teste subiria um servidor.
 */

export const DIMENSOES = ['talk', 'questions', 'objections', 'sentiment', 'moments'] as const;
export type Dimensao = (typeof DIMENSOES)[number];

/** Pesos originais da nota; somam 1. */
export const PESO: Record<Dimensao, number> = {
  talk: 0.2,
  questions: 0.25,
  objections: 0.25,
  sentiment: 0.15,
  moments: 0.15,
};

export const ROTULO_DA_DIMENSAO: Record<Dimensao, string> = {
  talk: 'Talk Ratio & Pace',
  questions: 'Qualidade de Perguntas',
  objections: 'Tratamento de Objeções',
  sentiment: 'Sentimento da Call',
  moments: 'Momentos Críticos',
};

/** `null` = não medido. Nunca use 0 para dizer "sem dado". */
export type Medidas = Record<Dimensao, number | null>;

export interface Consolidado {
  /** `null` quando nenhuma dimensão foi medida. */
  overall: number | null;
  medidas: Dimensao[];
  nao_medidas: Dimensao[];
  /** Fração do peso total coberta pelas dimensões medidas (0 a 1). */
  cobertura_do_peso: number;
}

export function consolidar(m: Medidas): Consolidado {
  const medidas = DIMENSOES.filter(d => typeof m[d] === 'number' && Number.isFinite(m[d] as number));
  const nao_medidas = DIMENSOES.filter(d => !medidas.includes(d));
  const pesoTotal = medidas.reduce((s, d) => s + PESO[d], 0);

  if (pesoTotal === 0) {
    return { overall: null, medidas: [], nao_medidas: [...DIMENSOES], cobertura_do_peso: 0 };
  }

  // Renormaliza: a nota é a média ponderada SÓ do que foi medido, para a
  // ausência de uma dimensão não puxar a nota para baixo nem para cima.
  const soma = medidas.reduce((s, d) => s + (m[d] as number) * PESO[d], 0);
  return {
    overall: Math.round(soma / pesoTotal),
    medidas,
    nao_medidas,
    cobertura_do_peso: Math.round(pesoTotal * 100) / 100,
  };
}

export function classificarSaude(s: number): 'poor' | 'fair' | 'good' | 'excellent' {
  if (s >= 80) return 'excellent';
  if (s >= 60) return 'good';
  if (s >= 40) return 'fair';
  return 'poor';
}

/** `health` medido pela análise, mapeado para a escala 0-100 do scorecard. */
export function notaDaSaude(h: string | null | undefined): number | null {
  const mapa: Record<string, number> = { excellent: 90, good: 70, fair: 50, poor: 25 };
  return h && h in mapa ? mapa[h] : null;
}

/** Sentimento categórico medido na gravação, na mesma escala. */
export function notaDoSentimento(s: string | null | undefined): number | null {
  const mapa: Record<string, number> = { positive: 80, neutral: 55, negative: 30 };
  return s && s in mapa ? mapa[s] : null;
}

export interface DimensaoPontuada {
  key: Dimensao;
  label: string;
  score: number;
}

/**
 * Forças e brechas saem apenas das dimensões medidas: dimensão sem medição não
 * pode ser elogio nem crítica ao vendedor.
 */
export function forcasEBrechas(m: Medidas): {
  forcas: DimensaoPontuada[];
  brechas: DimensaoPontuada[];
} {
  const pontuadas: DimensaoPontuada[] = DIMENSOES.filter(
    d => typeof m[d] === 'number' && Number.isFinite(m[d] as number)
  ).map(d => ({ key: d, label: ROTULO_DA_DIMENSAO[d], score: m[d] as number }));

  return {
    forcas: [...pontuadas].sort((a, b) => b.score - a.score).slice(0, 2),
    brechas: [...pontuadas].sort((a, b) => a.score - b.score).slice(0, 2),
  };
}

/** Média que ignora `null`; `null` quando não há nenhum valor medido. */
export function mediaIgnorandoNulo(valores: Array<number | null | undefined>): number | null {
  const nums = valores.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (nums.length === 0) return null;
  return Math.round((nums.reduce((s, v) => s + v, 0) / nums.length) * 10) / 10;
}
