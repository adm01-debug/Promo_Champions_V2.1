/**
 * Risco do negócio: interpreta o retorno de public.calculate_deal_risk_score e
 * decide quais sinais viram linha em public.deal_risk_signals. Módulo puro.
 *
 * Contrato do banco (corpo de private.calculate_deal_risk_score):
 *   { score 0-100, level 'low'|'medium'|'high', signals[{type,message,impact}],
 *     positive_indicators, updated_at }
 * O RPC NÃO grava nada: persistir é decisão da tela, por meio de
 * `sinaisParaPersistir`, que respeita o CHECK de deal_risk_signals.signal_type.
 */

export type NivelDeRisco = 'low' | 'medium' | 'high';

export interface SinalCalculado {
  type: 'risk' | 'opportunity' | string;
  message: string;
  impact: number;
}

export interface ResultadoDoRisco {
  score: number;
  level: NivelDeRisco;
  signals: SinalCalculado[];
  positive_indicators: number;
  updated_at: string | null;
}

export const ROTULO_DO_NIVEL: Record<NivelDeRisco, string> = {
  low: 'Risco baixo',
  medium: 'Risco médio',
  high: 'Risco alto',
};

export const TIPOS_DE_SINAL = [
  'stagnation',
  'no_contact',
  'engagement_drop',
  'price_resistance',
  'competitor_mentioned',
  'single_threaded',
  'overdue_followup',
] as const;
export type TipoDeSinal = (typeof TIPOS_DE_SINAL)[number];

export const ROTULO_DO_TIPO: Record<TipoDeSinal, string> = {
  stagnation: 'Estagnação',
  no_contact: 'Sem contato',
  engagement_drop: 'Queda de engajamento',
  price_resistance: 'Resistência a preço',
  competitor_mentioned: 'Concorrente citado',
  single_threaded: 'Single-threaded',
  overdue_followup: 'Follow-up atrasado',
};

export const SEVERIDADES = ['low', 'medium', 'high', 'critical'] as const;
export type Severidade = (typeof SEVERIDADES)[number];

export const ROTULO_DA_SEVERIDADE: Record<Severidade, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  critical: 'Crítica',
};

export interface SinalDeRisco {
  id: string;
  sale_id: string;
  signal_type: string;
  severity: string;
  description: string;
  detected_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
  metadata: unknown;
}

/** Normaliza o jsonb do RPC (que pode vir nulo/incompleto) sem lançar exceção. */
export function lerResultadoDoRisco(bruto: unknown): ResultadoDoRisco | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const r = bruto as Record<string, unknown>;
  const score = Number(r.score);
  if (!Number.isFinite(score)) return null;
  const level = r.level === 'medium' || r.level === 'high' ? r.level : 'low';
  const signals = Array.isArray(r.signals)
    ? (r.signals as unknown[])
        .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
        .map(s => ({
          type: String(s.type ?? ''),
          message: String(s.message ?? ''),
          impact: Number(s.impact ?? 0),
        }))
    : [];
  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    level,
    signals,
    positive_indicators: Number(r.positive_indicators ?? 0) || 0,
    updated_at: typeof r.updated_at === 'string' ? r.updated_at : null,
  };
}

/**
 * Só dois sinais do RPC têm correspondente no CHECK de deal_risk_signals:
 * "Single-threaded…" e "Estagnação…". "Falta Decisor" e "High Ticket" não têm
 * tipo válido na tabela e continuam apenas na leitura do cálculo.
 */
export function tipoDoSinalCalculado(mensagem: string): TipoDeSinal | null {
  const m = mensagem.trim().toLowerCase();
  if (m.startsWith('single-threaded')) return 'single_threaded';
  if (m.startsWith('estagnação') || m.startsWith('estagnacao')) return 'stagnation';
  return null;
}

export function severidadePorImpacto(impacto: number): Severidade {
  if (impacto >= 30) return 'high';
  if (impacto >= 20) return 'medium';
  return 'low';
}

export interface NovoSinal {
  sale_id: string;
  signal_type: TipoDeSinal;
  severity: Severidade;
  description: string;
  metadata: { origem: 'calculate_deal_risk_score'; impact: number; score: number };
}

/** Sinais de risco calculados que ainda não têm um sinal ABERTO do mesmo tipo na venda. */
export function sinaisParaPersistir(
  saleId: string,
  resultado: ResultadoDoRisco,
  abertos: Pick<SinalDeRisco, 'signal_type' | 'resolved_at'>[]
): NovoSinal[] {
  const tiposAbertos = new Set(
    abertos.filter(s => s.resolved_at === null).map(s => s.signal_type)
  );
  const novos: NovoSinal[] = [];
  for (const sinal of resultado.signals) {
    if (sinal.type !== 'risk') continue;
    const tipo = tipoDoSinalCalculado(sinal.message);
    if (!tipo || tiposAbertos.has(tipo)) continue;
    tiposAbertos.add(tipo);
    novos.push({
      sale_id: saleId,
      signal_type: tipo,
      severity: severidadePorImpacto(sinal.impact),
      description: sinal.message,
      metadata: {
        origem: 'calculate_deal_risk_score',
        impact: sinal.impact,
        score: resultado.score,
      },
    });
  }
  return novos;
}

const ORDEM_SEVERIDADE: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/** Abertos primeiro, depois por severidade e data (mais novo antes). */
export function ordenarSinais(sinais: SinalDeRisco[]): SinalDeRisco[] {
  return [...sinais].sort((a, b) => {
    const abertoA = a.resolved_at === null ? 0 : 1;
    const abertoB = b.resolved_at === null ? 0 : 1;
    if (abertoA !== abertoB) return abertoA - abertoB;
    const sev = (ORDEM_SEVERIDADE[a.severity] ?? 9) - (ORDEM_SEVERIDADE[b.severity] ?? 9);
    if (sev !== 0) return sev;
    return b.detected_at.localeCompare(a.detected_at);
  });
}
