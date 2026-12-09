import { describe, expect, it } from 'vitest';
import {
  movimentoDeLiga,
  resumoDoHistorico,
  type LinhaDoHistoricoDeLiga,
} from './leagueHistoryHelpers';

const linha = (p: Partial<LinhaDoHistoricoDeLiga>): LinhaDoHistoricoDeLiga => ({
  id: 'x',
  league_id: null,
  rank_achieved: null,
  xp_earned: null,
  season_date: null,
  promoted: false,
  demoted: false,
  leagues: null,
  ...p,
});

describe('leagueHistory', () => {
  it('classifica o movimento', () => {
    expect(movimentoDeLiga(linha({ promoted: true }))).toBe('promovido');
    expect(movimentoDeLiga(linha({ demoted: true }))).toBe('rebaixado');
    expect(movimentoDeLiga(linha({ promoted: null, demoted: null }))).toBe('manteve');
    expect(movimentoDeLiga(linha({ promoted: true, demoted: true }))).toBe('promovido');
  });
  it('resume promoções, rebaixamentos e melhor posição', () => {
    expect(
      resumoDoHistorico([
        linha({ promoted: true, rank_achieved: 2 }),
        linha({ demoted: true, rank_achieved: 9 }),
        linha({ rank_achieved: 0 }),
        linha({}),
      ])
    ).toEqual({ promocoes: 1, rebaixamentos: 1, melhorRank: 2, semanas: 4 });
  });
});
