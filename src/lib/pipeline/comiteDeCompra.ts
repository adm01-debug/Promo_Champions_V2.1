/**
 * Regras do comitê de compra de um negócio (tabela public.buying_committee).
 *
 * Módulo puro: sem I/O. A tela e o hook só chamam estas funções.
 */

export const PAPEIS_DO_COMITE = [
  'decision_maker',
  'economic_buyer',
  'champion',
  'influencer',
  'user',
  'blocker',
] as const;
export type PapelDoComite = (typeof PAPEIS_DO_COMITE)[number];

export const ROTULO_DO_PAPEL: Record<PapelDoComite, string> = {
  decision_maker: 'Decisor',
  economic_buyer: 'Comprador econômico',
  champion: 'Champion',
  influencer: 'Influenciador',
  user: 'Usuário',
  blocker: 'Bloqueador',
};

export const SENTIMENTOS = ['positive', 'neutral', 'negative'] as const;
export type SentimentoDoMembro = (typeof SENTIMENTOS)[number];

export const ROTULO_DO_SENTIMENTO: Record<SentimentoDoMembro, string> = {
  positive: 'Positivo',
  neutral: 'Neutro',
  negative: 'Negativo',
};

export const INFLUENCIA_MIN = 1;
export const INFLUENCIA_MAX = 5;

export interface MembroDoComite {
  id: string;
  sale_id: string | null;
  contact_name: string;
  role: string;
  sentiment: string | null;
  influence_level: number | null;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface EntradaDeMembro {
  contact_name: string;
  role: string;
  sentiment: string;
  influence_level: number;
  notes: string;
}

export const MEMBRO_VAZIO: EntradaDeMembro = {
  contact_name: '',
  role: 'influencer',
  sentiment: 'neutral',
  influence_level: 3,
  notes: '',
};

/** Devolve a lista de problemas (vazia = válido), já em português para o toast. */
export function validarMembro(entrada: EntradaDeMembro): string[] {
  const erros: string[] = [];
  if (entrada.contact_name.trim().length < 2) {
    erros.push('Informe o nome do contato (mínimo 2 caracteres).');
  }
  if (!PAPEIS_DO_COMITE.includes(entrada.role as PapelDoComite)) {
    erros.push('Escolha o papel do contato no comitê.');
  }
  if (!SENTIMENTOS.includes(entrada.sentiment as SentimentoDoMembro)) {
    erros.push('Escolha o sentimento do contato.');
  }
  if (
    !Number.isInteger(entrada.influence_level) ||
    entrada.influence_level < INFLUENCIA_MIN ||
    entrada.influence_level > INFLUENCIA_MAX
  ) {
    erros.push(`A influência deve ser de ${INFLUENCIA_MIN} a ${INFLUENCIA_MAX}.`);
  }
  return erros;
}

/** Converte a entrada do formulário no payload gravado (sem espaços sobrando). */
export function paraPayload(entrada: EntradaDeMembro) {
  return {
    contact_name: entrada.contact_name.trim(),
    role: entrada.role,
    sentiment: entrada.sentiment,
    influence_level: entrada.influence_level,
    notes: entrada.notes.trim() === '' ? null : entrada.notes.trim(),
  };
}

export function paraEntrada(membro: MembroDoComite): EntradaDeMembro {
  return {
    contact_name: membro.contact_name,
    role: membro.role,
    sentiment: membro.sentiment ?? 'neutral',
    influence_level: membro.influence_level ?? 3,
    notes: membro.notes ?? '',
  };
}

export type CoberturaDoComite = 'vazio' | 'fraca' | 'parcial' | 'forte';

export interface ResumoDoComite {
  total: number;
  temDecisor: boolean;
  /** Um único contato mapeado (ou nenhum): mesmo critério do cálculo de risco do banco. */
  singleThreaded: boolean;
  temBloqueador: boolean;
  influenciaMedia: number | null;
  sentimentoPredominante: SentimentoDoMembro | null;
  cobertura: CoberturaDoComite;
}

export function resumirComite(membros: MembroDoComite[]): ResumoDoComite {
  const total = membros.length;
  const temDecisor = membros.some(
    m => m.role === 'decision_maker' || m.role === 'economic_buyer'
  );
  const temBloqueador = membros.some(m => m.role === 'blocker');

  const niveis = membros
    .map(m => m.influence_level)
    .filter((n): n is number => typeof n === 'number');
  const influenciaMedia =
    niveis.length === 0
      ? null
      : Math.round((niveis.reduce((a, b) => a + b, 0) / niveis.length) * 10) / 10;

  const contagem: Record<SentimentoDoMembro, number> = {
    positive: 0,
    neutral: 0,
    negative: 0,
  };
  for (const m of membros) {
    if (m.sentiment && m.sentiment in contagem)
      contagem[m.sentiment as SentimentoDoMembro]++;
  }
  let sentimentoPredominante: SentimentoDoMembro | null = null;
  if (total > 0) {
    // Empate favorece o pior caso: o vendedor precisa enxergar o risco.
    sentimentoPredominante = (['negative', 'neutral', 'positive'] as const).reduce(
      (melhor, s) => (contagem[s] > contagem[melhor] ? s : melhor)
    );
  }

  let cobertura: CoberturaDoComite;
  if (total === 0) cobertura = 'vazio';
  else if (total === 1 || !temDecisor) cobertura = 'fraca';
  else if (total < 3) cobertura = 'parcial';
  else cobertura = 'forte';

  return {
    total,
    temDecisor,
    singleThreaded: total <= 1,
    temBloqueador,
    influenciaMedia,
    sentimentoPredominante,
    cobertura,
  };
}

export const ROTULO_DA_COBERTURA: Record<CoberturaDoComite, string> = {
  vazio: 'Sem contatos mapeados',
  fraca: 'Cobertura fraca',
  parcial: 'Cobertura parcial',
  forte: 'Cobertura forte',
};
