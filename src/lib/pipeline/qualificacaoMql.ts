/**
 * Qualificação MQL por BANT (Budget, Authority, Need, Timeline) — tabela
 * public.mql_qualifications. Módulo puro.
 */

export const STATUS_DA_QUALIFICACAO = [
  'pending',
  'qualified',
  'nurture',
  'unqualified',
] as const;
export type StatusDaQualificacao = (typeof STATUS_DA_QUALIFICACAO)[number];

export const ROTULO_DO_STATUS: Record<StatusDaQualificacao, string> = {
  pending: 'Pendente',
  qualified: 'Qualificado',
  nurture: 'Em nutrição',
  unqualified: 'Não qualificado',
};

export interface Qualificacao {
  id: string;
  sale_id: string | null;
  qualified_by: string | null;
  budget_range: string | null;
  authority_level: string | null;
  need_urgency: string | null;
  timeline: string | null;
  pain_points: string[] | null;
  competitors: string[] | null;
  decision_process: string | null;
  qualification_status: string | null;
  unqualified_reason: string | null;
  nurture_reason: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface EntradaDeQualificacao {
  budget_range: string;
  authority_level: string;
  need_urgency: string;
  timeline: string;
  /** Uma por linha ou separadas por vírgula. */
  pain_points: string;
  competitors: string;
  decision_process: string;
  qualification_status: StatusDaQualificacao;
  unqualified_reason: string;
  nurture_reason: string;
}

export const QUALIFICACAO_VAZIA: EntradaDeQualificacao = {
  budget_range: '',
  authority_level: '',
  need_urgency: '',
  timeline: '',
  pain_points: '',
  competitors: '',
  decision_process: '',
  qualification_status: 'pending',
  unqualified_reason: '',
  nurture_reason: '',
};

export function textoParaLista(texto: string): string[] {
  const vistos = new Set<string>();
  const lista: string[] = [];
  for (const parte of texto.split(/[\n,;]/)) {
    const item = parte.trim();
    const chave = item.toLowerCase();
    if (item !== '' && !vistos.has(chave)) {
      vistos.add(chave);
      lista.push(item);
    }
  }
  return lista;
}

export function listaParaTexto(lista: string[] | null | undefined): string {
  return (lista ?? []).join('\n');
}

const preenchido = (v: string) => v.trim() !== '';

export interface PontuacaoBant {
  budget: boolean;
  authority: boolean;
  need: boolean;
  timeline: boolean;
  /** 0 a 4: quantas dimensões BANT estão respondidas. */
  pontos: number;
}

export function pontuarBant(
  q: Pick<
    EntradaDeQualificacao,
    'budget_range' | 'authority_level' | 'need_urgency' | 'timeline'
  >
): PontuacaoBant {
  const budget = preenchido(q.budget_range);
  const authority = preenchido(q.authority_level);
  const need = preenchido(q.need_urgency);
  const timeline = preenchido(q.timeline);
  return {
    budget,
    authority,
    need,
    timeline,
    pontos: [budget, authority, need, timeline].filter(Boolean).length,
  };
}

/** Problemas que impedem salvar (vazio = válido). */
export function validarQualificacao(entrada: EntradaDeQualificacao): string[] {
  const erros: string[] = [];
  const bant = pontuarBant(entrada);

  if (entrada.qualification_status === 'qualified' && bant.pontos < 3) {
    erros.push('Para marcar como qualificado, responda ao menos 3 das 4 dimensões BANT.');
  }
  if (
    entrada.qualification_status === 'unqualified' &&
    !preenchido(entrada.unqualified_reason)
  ) {
    erros.push('Informe o motivo da desqualificação.');
  }
  if (entrada.qualification_status === 'nurture' && !preenchido(entrada.nurture_reason)) {
    erros.push('Informe o motivo de manter o lead em nutrição.');
  }
  return erros;
}

/** Sugestão de status a partir do BANT, mostrada como dica (não grava sozinha). */
export function sugerirStatus(bant: PontuacaoBant): StatusDaQualificacao {
  if (bant.pontos >= 3) return 'qualified';
  if (bant.pontos >= 1) return 'nurture';
  return 'pending';
}

export function paraPayload(entrada: EntradaDeQualificacao) {
  const nulo = (v: string) => (preenchido(v) ? v.trim() : null);
  const emNutricao = entrada.qualification_status === 'nurture';
  const desqualificado = entrada.qualification_status === 'unqualified';
  return {
    budget_range: nulo(entrada.budget_range),
    authority_level: nulo(entrada.authority_level),
    need_urgency: nulo(entrada.need_urgency),
    timeline: nulo(entrada.timeline),
    pain_points: textoParaLista(entrada.pain_points),
    competitors: textoParaLista(entrada.competitors),
    decision_process: nulo(entrada.decision_process),
    qualification_status: entrada.qualification_status,
    // Motivo só vale para o status correspondente: evita lixo ao mudar de status.
    unqualified_reason: desqualificado ? nulo(entrada.unqualified_reason) : null,
    nurture_reason: emNutricao ? nulo(entrada.nurture_reason) : null,
  };
}

export function paraEntrada(q: Qualificacao): EntradaDeQualificacao {
  const status = STATUS_DA_QUALIFICACAO.includes(
    q.qualification_status as StatusDaQualificacao
  )
    ? (q.qualification_status as StatusDaQualificacao)
    : 'pending';
  return {
    budget_range: q.budget_range ?? '',
    authority_level: q.authority_level ?? '',
    need_urgency: q.need_urgency ?? '',
    timeline: q.timeline ?? '',
    pain_points: listaParaTexto(q.pain_points),
    competitors: listaParaTexto(q.competitors),
    decision_process: q.decision_process ?? '',
    qualification_status: status,
    unqualified_reason: q.unqualified_reason ?? '',
    nurture_reason: q.nurture_reason ?? '',
  };
}
