/**
 * Regras puras da configuração de coaching (admin): pesos do scorecard,
 * benchmarks de métricas de chamada e gatilhos palavra-chave → material.
 * Sem React nem Supabase: tudo aqui é testável isolado.
 */
import { DIMENSION_LABELS, DIMENSOES_DO_SCORECARD } from './coachingHelpers';

// ---------------------------------------------------------------- Scorecard

export interface LinhaDePeso {
  /** Chave da dimensão (talk, questions, objections, sentiment, moments). */
  nome: string;
  peso: number;
  ativo: boolean;
}

export interface ResultadoDosPesos {
  soma: number;
  valido: boolean;
  mensagem: string | null;
}

/** Soma dos pesos das dimensões ativas tem de fechar exatamente 100. */
export function validarPesos(linhas: LinhaDePeso[]): ResultadoDosPesos {
  const ativas = linhas.filter(l => l.ativo);
  if (ativas.length === 0) {
    return { soma: 0, valido: false, mensagem: 'Ative ao menos uma dimensão.' };
  }
  const invalida = ativas.find(
    l => !Number.isInteger(l.peso) || l.peso < 0 || l.peso > 100
  );
  if (invalida) {
    return {
      soma: ativas.reduce((acc, l) => acc + (Number.isFinite(l.peso) ? l.peso : 0), 0),
      valido: false,
      mensagem: `Peso de "${rotuloDaDimensao(invalida.nome)}" deve ser inteiro de 0 a 100.`,
    };
  }
  const soma = ativas.reduce((acc, l) => acc + l.peso, 0);
  if (soma !== 100) {
    return {
      soma,
      valido: false,
      mensagem: `Os pesos somam ${soma}; precisam somar 100.`,
    };
  }
  return { soma, valido: true, mensagem: null };
}

/**
 * Redistribui os pesos das dimensões ativas proporcionalmente para somar 100
 * (maior resto). Dimensão inativa fica com 0. Se todas as ativas estão em 0,
 * divide igualmente.
 */
export function normalizarPesos(linhas: LinhaDePeso[]): LinhaDePeso[] {
  const ativas = linhas.filter(l => l.ativo);
  if (ativas.length === 0) return linhas.map(l => ({ ...l }));
  const total = ativas.reduce((acc, l) => acc + Math.max(0, l.peso || 0), 0);
  const base = ativas.map(l =>
    total > 0 ? (Math.max(0, l.peso || 0) * 100) / total : 100 / ativas.length
  );
  const pisos = base.map(Math.floor);
  let faltam = 100 - pisos.reduce((a, b) => a + b, 0);
  const ordem = base
    .map((v, i) => ({ i, resto: v - Math.floor(v) }))
    .sort((a, b) => b.resto - a.resto || a.i - b.i);
  for (const { i } of ordem) {
    if (faltam <= 0) break;
    pisos[i] = (pisos[i] ?? 0) + 1;
    faltam -= 1;
  }
  let k = 0;
  return linhas.map(l => (l.ativo ? { ...l, peso: pisos[k++] ?? 0 } : { ...l, peso: 0 }));
}

export function rotuloDaDimensao(nome: string): string {
  return DIMENSION_LABELS[nome] ?? nome;
}

export interface NotasPorDimensao {
  talk: number | null;
  questions: number | null;
  objections: number | null;
  sentiment: number | null;
  moments: number | null;
}

/**
 * Nota geral recalculada com os pesos da empresa. Dimensão sem análise (null)
 * sai da conta e os pesos restantes são reescalados — a mesma lógica de
 * "não medido ≠ 0" do scorecard. Retorna null sem nenhuma dimensão medida
 * com peso > 0.
 */
export function notaPonderada(
  notas: NotasPorDimensao,
  pesos: Record<string, number>
): { nota: number; cobertura: number } | null {
  let somaPesos = 0;
  let somaPesosMedidos = 0;
  let acumulado = 0;
  for (const dim of DIMENSOES_DO_SCORECARD) {
    const peso = pesos[dim] ?? 0;
    if (peso <= 0) continue;
    somaPesos += peso;
    const nota = notas[dim];
    if (typeof nota === 'number' && Number.isFinite(nota)) {
      somaPesosMedidos += peso;
      acumulado += nota * peso;
    }
  }
  if (somaPesosMedidos === 0 || somaPesos === 0) return null;
  return {
    nota: Math.round(acumulado / somaPesosMedidos),
    cobertura: somaPesosMedidos / somaPesos,
  };
}

// --------------------------------------------------------------- Benchmarks

export interface MetricaDeBenchmark {
  metric: string;
  label: string;
  unidade: string;
  /** Coluna de call_conversation_metrics (ou null quando vem do scorecard). */
  origem: 'conversation_metrics' | 'scorecard';
  coluna: string;
  /** Multiplicador do valor gravado para a unidade do benchmark (razão 0..1 vira %). */
  fator: number;
}

export const METRICAS_DE_BENCHMARK: MetricaDeBenchmark[] = [
  {
    metric: 'seller_talk_ratio',
    label: 'Fala do vendedor',
    unidade: '%',
    origem: 'conversation_metrics',
    coluna: 'seller_talk_ratio',
    fator: 100,
  },
  {
    metric: 'silence_ratio',
    label: 'Silêncio',
    unidade: '%',
    origem: 'conversation_metrics',
    coluna: 'silence_ratio',
    fator: 100,
  },
  {
    metric: 'longest_monologue_seconds',
    label: 'Maior monólogo',
    unidade: 's',
    origem: 'conversation_metrics',
    coluna: 'longest_monologue_seconds',
    fator: 1,
  },
  {
    metric: 'interruptions_count',
    label: 'Interrupções',
    unidade: '',
    origem: 'conversation_metrics',
    coluna: 'interruptions_count',
    fator: 1,
  },
  {
    metric: 'seller_words_per_minute',
    label: 'Palavras por minuto (vendedor)',
    unidade: 'ppm',
    origem: 'conversation_metrics',
    coluna: 'seller_words_per_minute',
    fator: 1,
  },
  {
    metric: 'pace_score',
    label: 'Nota de ritmo',
    unidade: '',
    origem: 'conversation_metrics',
    coluna: 'pace_score',
    fator: 1,
  },
  {
    metric: 'engagement_score',
    label: 'Nota de engajamento',
    unidade: '',
    origem: 'conversation_metrics',
    coluna: 'engagement_score',
    fator: 1,
  },
  {
    metric: 'overall_score',
    label: 'Nota geral do scorecard',
    unidade: '',
    origem: 'scorecard',
    coluna: 'overall_score',
    fator: 1,
  },
];

export interface BenchmarkEditavel {
  p25: number;
  p50: number;
  p75: number;
  target_min: number;
  target_max: number;
}

/** p25 ≤ p50 ≤ p75, meta mínima ≤ máxima, tudo finito e não negativo. */
export function validarBenchmark(b: BenchmarkEditavel): string | null {
  const valores = [b.p25, b.p50, b.p75, b.target_min, b.target_max];
  if (valores.some(v => typeof v !== 'number' || !Number.isFinite(v))) {
    return 'Preencha todos os campos com números.';
  }
  if (valores.some(v => v < 0)) return 'Valores não podem ser negativos.';
  if (!(b.p25 <= b.p50 && b.p50 <= b.p75)) {
    return 'Os percentis precisam seguir p25 ≤ p50 ≤ p75.';
  }
  if (b.target_min > b.target_max) return 'Meta mínima não pode passar da meta máxima.';
  return null;
}

export type FaixaDoBenchmark = 'abaixo_p25' | 'p25_p50' | 'p50_p75' | 'acima_p75';

export function faixaDoBenchmark(valor: number, b: BenchmarkEditavel): FaixaDoBenchmark {
  if (valor < b.p25) return 'abaixo_p25';
  if (valor < b.p50) return 'p25_p50';
  if (valor < b.p75) return 'p50_p75';
  return 'acima_p75';
}

export const ROTULO_DA_FAIXA: Record<FaixaDoBenchmark, string> = {
  abaixo_p25: 'Abaixo do p25 da equipe',
  p25_p50: 'Entre p25 e p50',
  p50_p75: 'Entre p50 e p75',
  acima_p75: 'Acima do p75',
};

export function dentroDaMeta(valor: number, b: BenchmarkEditavel): boolean {
  return valor >= b.target_min && valor <= b.target_max;
}

// ------------------------------------------------------------------ Gatilhos

export const TIPOS_DE_ACAO = [
  { valor: 'battlecard', rotulo: 'Battle card' },
  { valor: 'material', rotulo: 'Material de apoio' },
  { valor: 'script', rotulo: 'Script / roteiro' },
] as const;

export function rotuloDaAcao(valor: string | null): string {
  return TIPOS_DE_ACAO.find(t => t.valor === valor)?.rotulo ?? valor ?? 'Material';
}

/** Minúsculas, sem acento e com espaços colapsados: base da comparação. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function validarGatilho(palavra: string, ativoId: string | null): string | null {
  if (normalizarTexto(palavra).length < 3) {
    return 'A palavra-chave precisa de ao menos 3 caracteres.';
  }
  if (!ativoId) return 'Escolha o material que deve ser sugerido.';
  return null;
}

export interface GatilhoDeChamada {
  id: string;
  trigger_keyword: string;
  action_type: string | null;
  target_asset_id: string | null;
  is_active: boolean | null;
}

export interface GatilhoAcionado {
  gatilho: GatilhoDeChamada;
  ocorrencias: number;
}

function escaparRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Gatilhos ativos cuja palavra-chave aparece no texto (transcrição + resumo).
 * Comparação sem acento/caixa e por palavra inteira ("preco" não casa com
 * "precocidade"). Um mesmo material é sugerido uma vez só (o gatilho com mais
 * ocorrências vence). Ordena por ocorrências.
 */
export function acharGatilhos(
  texto: string,
  gatilhos: GatilhoDeChamada[]
): GatilhoAcionado[] {
  const alvo = normalizarTexto(texto);
  if (!alvo) return [];
  const acionados: GatilhoAcionado[] = [];
  for (const g of gatilhos) {
    if (g.is_active === false || !g.target_asset_id) continue;
    const palavra = normalizarTexto(g.trigger_keyword);
    if (palavra.length < 3) continue;
    const re = new RegExp(`(?<![a-z0-9])${escaparRegex(palavra)}(?![a-z0-9])`, 'g');
    const ocorrencias = alvo.match(re)?.length ?? 0;
    if (ocorrencias > 0) acionados.push({ gatilho: g, ocorrencias });
  }
  acionados.sort((a, b) => b.ocorrencias - a.ocorrencias);
  const vistos = new Set<string>();
  return acionados.filter(a => {
    const ativo = a.gatilho.target_asset_id as string;
    if (vistos.has(ativo)) return false;
    vistos.add(ativo);
    return true;
  });
}

/**
 * Pesos em vigor: só dimensões ativas, e só se a configuração salva fecha 100.
 * Configuração incompleta/inválida devolve null — as telas caem no cálculo padrão.
 */
export function pesosDaEmpresa(
  linhas: Array<{
    dimension_name: string;
    weight: number | null;
    is_active: boolean | null;
  }>
): Record<string, number> | null {
  const validas = linhas
    .filter(l => (DIMENSOES_DO_SCORECARD as readonly string[]).includes(l.dimension_name))
    .map(l => ({
      nome: l.dimension_name,
      peso: l.weight ?? 0,
      ativo: l.is_active !== false,
    }));
  if (!validarPesos(validas).valido) return null;
  return Object.fromEntries(validas.filter(l => l.ativo).map(l => [l.nome, l.peso]));
}
