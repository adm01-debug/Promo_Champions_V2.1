export interface SnapshotDaArena {
  snapshot_date: string;
  salesperson_id: string;
  rank: number;
  progress: number;
  total_sales: number;
  deals_count: number;
  score: number | null;
}

export interface PontoDePosicao {
  data: string;
  rank: number;
  progress: number;
}

export interface EvolucaoDePosicao {
  pontos: PontoDePosicao[];
  /** Posições ganhas do primeiro ao último dia (positivo = subiu). */
  variacao: number | null;
  melhor: number | null;
}

/** Série de posição de um vendedor, em ordem de data. */
export function evolucaoDePosicao(
  snapshots: SnapshotDaArena[],
  salespersonId: string
): EvolucaoDePosicao {
  const pontos = snapshots
    .filter(s => s.salesperson_id === salespersonId)
    .sort((a, b) => a.snapshot_date.localeCompare(b.snapshot_date))
    .map(s => ({ data: s.snapshot_date, rank: s.rank, progress: Number(s.progress) }));
  const primeiro = pontos[0];
  const ultimo = pontos[pontos.length - 1];
  if (!primeiro || !ultimo) return { pontos, variacao: null, melhor: null };
  return {
    pontos,
    variacao: pontos.length > 1 ? primeiro.rank - ultimo.rank : null,
    melhor: Math.min(...pontos.map(p => p.rank)),
  };
}

export interface EntradaDoPlacar {
  salesperson_id: string;
  progress: number;
  total_sales: number;
  deals_count: number;
  score?: number | null;
}

/**
 * Linhas do snapshot do dia a partir do placar atual. Mesmo critério da função
 * de banco (rank = posição por progresso decrescente; desempate estável pela
 * ordem recebida), para o botão do admin gerar o que o check-in geraria.
 */
export function linhasDoSnapshot(
  placar: EntradaDoPlacar[],
  seasonId: string,
  data: string
) {
  return [...placar]
    .sort((a, b) => Number(b.progress) - Number(a.progress))
    .map((e, i) => ({
      season_id: seasonId,
      salesperson_id: e.salesperson_id,
      snapshot_date: data,
      rank: i + 1,
      progress: Number(e.progress),
      total_sales: Number(e.total_sales ?? 0),
      deals_count: Number(e.deals_count ?? 0),
      score: e.score ?? null,
    }));
}
