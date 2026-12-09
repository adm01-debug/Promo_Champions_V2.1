/**
 * Inspeção de pipeline (tabela public.pipeline_inspections): foto do negócio
 * no momento da revisão do gestor. Módulo puro.
 */

export const CATEGORIAS_DE_FORECAST = [
  'commit',
  'best_case',
  'pipeline',
  'omitted',
  'closed',
] as const;
export type CategoriaDeForecast = (typeof CATEGORIAS_DE_FORECAST)[number];

export const ROTULO_DA_CATEGORIA: Record<CategoriaDeForecast, string> = {
  commit: 'Commit',
  best_case: 'Best case',
  pipeline: 'Pipeline',
  omitted: 'Omitido',
  closed: 'Fechado',
};

export interface VendaParaInspecao {
  status: string;
  amount: number | null;
  forecast_category: string | null;
}

export interface SinalAbertoResumo {
  id: string;
  signal_type: string;
  severity: string;
  description: string;
}

export interface Inspecao {
  id: string;
  sale_id: string | null;
  inspector_id: string | null;
  status_at_inspection: string | null;
  amount_at_inspection: number | null;
  forecast_category_at_inspection: string | null;
  notes: string | null;
  risk_signals: unknown;
  next_steps_agreed: string[] | null;
  created_at: string | null;
}

export interface EntradaDeInspecao {
  notes: string;
  /** Um próximo passo por linha. */
  next_steps: string;
}

export function passosDeTexto(texto: string): string[] {
  return texto
    .split('\n')
    .map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(l => l !== '');
}

/** Problemas que impedem registrar (vazio = válido). */
export function validarInspecao(entrada: EntradaDeInspecao): string[] {
  if (entrada.notes.trim() === '' && passosDeTexto(entrada.next_steps).length === 0) {
    return ['Escreva uma observação ou ao menos um próximo passo acordado.'];
  }
  return [];
}

const CATEGORIAS = new Set<string>(CATEGORIAS_DE_FORECAST);

/**
 * Monta o payload gravado: status/valor/forecast são o SNAPSHOT da venda no
 * instante da inspeção (não vêm do formulário, para o histórico não ser editável).
 */
export function montarInspecao(
  saleId: string,
  inspectorId: string,
  venda: VendaParaInspecao,
  entrada: EntradaDeInspecao,
  sinaisAbertos: SinalAbertoResumo[]
) {
  const notas = entrada.notes.trim();
  return {
    sale_id: saleId,
    inspector_id: inspectorId,
    status_at_inspection: venda.status,
    amount_at_inspection: venda.amount,
    forecast_category_at_inspection:
      venda.forecast_category && CATEGORIAS.has(venda.forecast_category)
        ? (venda.forecast_category as CategoriaDeForecast)
        : null,
    notes: notas === '' ? null : notas,
    risk_signals: sinaisAbertos.map(s => ({
      id: s.id,
      type: s.signal_type,
      severity: s.severity,
      description: s.description,
    })),
    next_steps_agreed: passosDeTexto(entrada.next_steps),
  };
}

/** Quantos sinais de risco estavam anexados à inspeção (jsonb de formato livre). */
export function contarSinaisDaInspecao(risk: unknown): number {
  return Array.isArray(risk) ? risk.length : 0;
}

export interface VariacaoEntreInspecoes {
  statusMudou: boolean;
  deltaValor: number | null;
}

/** Compara a inspeção mais nova com a anterior (lista vem do mais novo para o mais antigo). */
export function variacaoDaInspecao(
  atual: Inspecao,
  anterior: Inspecao | undefined
): VariacaoEntreInspecoes | null {
  if (!anterior) return null;
  const a = atual.amount_at_inspection;
  const b = anterior.amount_at_inspection;
  return {
    statusMudou: atual.status_at_inspection !== anterior.status_at_inspection,
    deltaValor: a != null && b != null ? Number(a) - Number(b) : null,
  };
}
