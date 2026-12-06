import { OPEN_SALE_STATUSES } from '@/constants';

export type DealAberto = { amount: number | null; status: string | null };

/**
 * Projeção ponderada do pipeline aberto: soma amount x probabilidade do estágio.
 * Só entra status de OPEN_SALE_STATUSES (constants/index.ts:74) — a consulta
 * anterior usava `not in (completed,lost)`, que deixava passar won, closed
 * (probabilidade 1) e cancelled, inflando a projeção com negócio já fechado.
 */
export function projecaoPonderada(
  deals: DealAberto[],
  probabilidades: Record<string, number>
): number {
  const abertos: readonly string[] = OPEN_SALE_STATUSES;
  return deals.reduce((soma, d) => {
    const status = d.status ?? '';
    if (!abertos.includes(status)) return soma;
    const peso = probabilidades[status] ?? 0;
    const valor = d.amount ?? 0;
    if (!Number.isFinite(valor) || !Number.isFinite(peso)) return soma;
    return soma + valor * peso;
  }, 0);
}

/**
 * Confiança medida: 100 menos o MAPE médio das últimas apurações de
 * forecast_accuracy (mape em pontos percentuais, compute-forecast-accuracy
 * /index.ts:79). Devolve null quando não há apuração — antes a tela mostrava
 * 40 + 0,5 x nº de negócios, que media volume de linha, não acerto.
 */
export function confiancaPelaAcuracia(mapes: (number | null)[]): number | null {
  const validos = mapes
    .filter((m): m is number => typeof m === 'number')
    .filter(m => Number.isFinite(m) && m >= 0);
  if (validos.length === 0) return null;
  const medio = validos.reduce((soma, m) => soma + m, 0) / validos.length;
  return Math.min(100, Math.max(0, Math.round(100 - medio)));
}
