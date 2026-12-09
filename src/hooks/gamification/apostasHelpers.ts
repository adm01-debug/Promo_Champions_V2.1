export interface ApostaDeDesempenho {
  id: string;
  salesperson_id: string;
  bet_type: string;
  target_value: number;
  current_value: number;
  xp_wagered: number;
  xp_multiplier: number;
  status: string;
  description: string | null;
  ends_at: string;
  resolved_at: string | null;
  salespeople: { name: string } | null;
}

export type SituacaoDaAposta =
  'em_andamento' | 'ganha_pendente' | 'vencida_pendente' | 'resolvida';

/**
 * Espelha a condição de private.settle_performance_bets():
 * ativa e (meta batida OU prazo vencido) = pendente de liquidação;
 * meta batida tem prioridade sobre prazo vencido.
 */
export function situacaoDaAposta(
  a: ApostaDeDesempenho,
  agora: Date = new Date()
): SituacaoDaAposta {
  if (a.status !== 'active') return 'resolvida';
  if (a.current_value >= a.target_value) return 'ganha_pendente';
  if (new Date(a.ends_at).getTime() < agora.getTime()) return 'vencida_pendente';
  return 'em_andamento';
}

/** XP que a liquidação credita (ganha) ou debita (perdida). */
export function xpDaLiquidacao(a: ApostaDeDesempenho): number {
  const s = situacaoDaAposta(a);
  if (s === 'ganha_pendente') return Math.round(a.xp_wagered * a.xp_multiplier);
  if (s === 'vencida_pendente') return -a.xp_wagered;
  return 0;
}

export function resumoDasApostas(
  apostas: ApostaDeDesempenho[],
  agora: Date = new Date()
) {
  let emAndamento = 0;
  let ganhasPendentes = 0;
  let vencidasPendentes = 0;
  let resolvidas = 0;
  for (const a of apostas) {
    const s = situacaoDaAposta(a, agora);
    if (s === 'em_andamento') emAndamento += 1;
    else if (s === 'ganha_pendente') ganhasPendentes += 1;
    else if (s === 'vencida_pendente') vencidasPendentes += 1;
    else resolvidas += 1;
  }
  return {
    emAndamento,
    ganhasPendentes,
    vencidasPendentes,
    resolvidas,
    pendentes: ganhasPendentes + vencidasPendentes,
  };
}
