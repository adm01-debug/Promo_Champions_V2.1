/**
 * Health score v2 de uma conta (retorno de public.compute_customer_health_v2).
 * Módulo puro. Pesos e faixas espelham o corpo da função no banco:
 *   final = ticket·0,20 + nps·0,20 + csat·0,15 + uso·0,25 + renovação·0,20
 *   ação: <30 reunião executiva · <50 call de retenção · >80 upsell.
 */

export interface SaudeV2 {
  account_id: string;
  health_score: number;
  ticket_factor: number;
  nps_factor: number;
  csat_factor: number;
  usage_factor: number;
  renewal_factor: number;
  recommended_action: string;
}

export type FaixaDeSaude = 'critica' | 'risco' | 'estavel' | 'excelente';

export const ROTULO_DA_FAIXA: Record<FaixaDeSaude, string> = {
  critica: 'Crítica',
  risco: 'Em risco',
  estavel: 'Estável',
  excelente: 'Excelente',
};

export function faixaDeSaude(score: number): FaixaDeSaude {
  if (score < 30) return 'critica';
  if (score < 50) return 'risco';
  if (score > 80) return 'excelente';
  return 'estavel';
}

export const PESO_DOS_FATORES = {
  ticket_factor: 0.2,
  nps_factor: 0.2,
  csat_factor: 0.15,
  usage_factor: 0.25,
  renewal_factor: 0.2,
} as const;

export const ROTULO_DO_FATOR: Record<keyof typeof PESO_DOS_FATORES, string> = {
  ticket_factor: 'Tickets',
  nps_factor: 'NPS',
  csat_factor: 'CSAT',
  usage_factor: 'Adoção',
  renewal_factor: 'Renovação',
};

export interface FatorDeSaude {
  chave: keyof typeof PESO_DOS_FATORES;
  rotulo: string;
  valor: number;
  peso: number;
  /** Pontos que o fator soma ao score final. */
  contribuicao: number;
}

/** Fatores do mais fraco para o mais forte: o primeiro é onde agir. */
export function fatoresDaSaude(saude: SaudeV2): FatorDeSaude[] {
  return (Object.keys(PESO_DOS_FATORES) as Array<keyof typeof PESO_DOS_FATORES>)
    .map(chave => ({
      chave,
      rotulo: ROTULO_DO_FATOR[chave],
      valor: Number(saude[chave]),
      peso: PESO_DOS_FATORES[chave],
      contribuicao: Math.round(Number(saude[chave]) * PESO_DOS_FATORES[chave] * 10) / 10,
    }))
    .sort((a, b) => a.valor - b.valor);
}

/** O RPC devolve uma linha (TABLE); aceita também o objeto direto. */
export function lerSaudeV2(bruto: unknown): SaudeV2 | null {
  const linha = Array.isArray(bruto) ? bruto[0] : bruto;
  if (!linha || typeof linha !== 'object') return null;
  const r = linha as Record<string, unknown>;
  const score = Number(r.health_score);
  if (!Number.isFinite(score)) return null;
  return {
    account_id: String(r.account_id ?? ''),
    health_score: score,
    ticket_factor: Number(r.ticket_factor ?? 0),
    nps_factor: Number(r.nps_factor ?? 0),
    csat_factor: Number(r.csat_factor ?? 0),
    usage_factor: Number(r.usage_factor ?? 0),
    renewal_factor: Number(r.renewal_factor ?? 0),
    recommended_action: String(r.recommended_action ?? ''),
  };
}
