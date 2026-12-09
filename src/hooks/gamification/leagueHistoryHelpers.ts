export interface LinhaDoHistoricoDeLiga {
  id: string;
  league_id: string | null;
  rank_achieved: number | null;
  xp_earned: number | null;
  season_date: string | null;
  promoted: boolean | null;
  demoted: boolean | null;
  leagues: { name: string; tier: number; icon: string } | null;
}

export type MovimentoDeLiga = 'promovido' | 'rebaixado' | 'manteve';

/** Promoção tem prioridade se (por inconsistência) as duas flags vierem true. */
export function movimentoDeLiga(
  l: Pick<LinhaDoHistoricoDeLiga, 'promoted' | 'demoted'>
): MovimentoDeLiga {
  if (l.promoted) return 'promovido';
  if (l.demoted) return 'rebaixado';
  return 'manteve';
}

export const ROTULO_DO_MOVIMENTO: Record<MovimentoDeLiga, string> = {
  promovido: 'Promovido',
  rebaixado: 'Rebaixado',
  manteve: 'Manteve a liga',
};

export function resumoDoHistorico(linhas: LinhaDoHistoricoDeLiga[]) {
  let promocoes = 0;
  let rebaixamentos = 0;
  let melhorRank: number | null = null;
  for (const l of linhas) {
    const m = movimentoDeLiga(l);
    if (m === 'promovido') promocoes += 1;
    if (m === 'rebaixado') rebaixamentos += 1;
    if (typeof l.rank_achieved === 'number' && l.rank_achieved > 0) {
      melhorRank =
        melhorRank === null ? l.rank_achieved : Math.min(melhorRank, l.rank_achieved);
    }
  }
  return { promocoes, rebaixamentos, melhorRank, semanas: linhas.length };
}
