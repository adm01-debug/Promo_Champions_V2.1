/**
 * BANT que o SDR grava em `sales.enrichment_data` ao qualificar o lead
 * (src/components/sdr/MQLQualificationForm.tsx). Módulo puro: traduz os códigos
 * dos selects para rótulo em PT-BR e ignora as outras chaves do jsonb (as do
 * fluxo de enriquecimento: linkedin_url, company_size, industry).
 */

/** Mesmos rótulos dos selects do formulário do SDR. */
export const ROTULO_DO_ORCAMENTO: Record<string, string> = {
  low: 'Baixo (< R$ 5k)',
  mid: 'Médio (R$ 5k - 20k)',
  high: 'Alto (> R$ 20k)',
};

export const ROTULO_DA_AUTORIDADE: Record<string, string> = {
  influencer: 'Influenciador',
  decision_maker: 'Tomador de Decisão',
  gatekeeper: 'Gatekeeper',
};

export const ROTULO_DO_TIMING: Record<string, string> = {
  urgent: 'Imediato (1 mês)',
  short: 'Curto Prazo (3 meses)',
  long: 'Longo Prazo (6+ meses)',
};

export interface BantDoHandoff {
  /** Rótulo do orçamento, ou null quando o SDR não preencheu. */
  budget: string | null;
  authority: string | null;
  timing: string | null;
  pains: string | null;
  /** ISO da qualificação, quando gravado. */
  qualificadoEm: string | null;
}

export const BANT_VAZIO: BantDoHandoff = {
  budget: null,
  authority: null,
  timing: null,
  pains: null,
  qualificadoEm: null,
};

function texto(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim();
  return limpo === '' ? null : limpo;
}

/** Código conhecido vira rótulo; desconhecido é exibido como veio (não some). */
function rotular(mapa: Record<string, string>, valor: unknown): string | null {
  const bruto = texto(valor);
  if (bruto === null) return null;
  return mapa[bruto] ?? bruto;
}

export function lerBantDoHandoff(enrichmentData: unknown): BantDoHandoff {
  if (enrichmentData === null || typeof enrichmentData !== 'object') return BANT_VAZIO;
  const dados = enrichmentData as Record<string, unknown>;
  return {
    budget: rotular(ROTULO_DO_ORCAMENTO, dados.budget),
    authority: rotular(ROTULO_DA_AUTORIDADE, dados.authority),
    timing: rotular(ROTULO_DO_TIMING, dados.timing),
    pains: texto(dados.pains),
    qualificadoEm: texto(dados.qualification_date),
  };
}

/** True quando há ao menos uma dimensão BANT para exibir. */
export function temBant(bant: BantDoHandoff): boolean {
  return (
    bant.budget !== null ||
    bant.authority !== null ||
    bant.timing !== null ||
    bant.pains !== null
  );
}
