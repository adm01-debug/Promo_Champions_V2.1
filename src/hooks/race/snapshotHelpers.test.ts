import { describe, expect, it } from 'vitest';
import {
  evolucaoDePosicao,
  linhasDoSnapshot,
  type SnapshotDaArena,
} from './snapshotHelpers';

const snap = (data: string, sp: string, rank: number): SnapshotDaArena => ({
  snapshot_date: data,
  salesperson_id: sp,
  rank,
  progress: 10 * rank,
  total_sales: 0,
  deals_count: 0,
  score: null,
});

describe('evolucaoDePosicao', () => {
  it('filtra o vendedor, ordena por data e calcula ganho de posições', () => {
    const r = evolucaoDePosicao(
      [
        snap('2026-12-03', 'a', 2),
        snap('2026-12-01', 'a', 5),
        snap('2026-12-02', 'b', 1),
        snap('2026-12-02', 'a', 3),
      ],
      'a'
    );
    expect(r.pontos.map(p => p.rank)).toEqual([5, 3, 2]);
    expect(r.variacao).toBe(3);
    expect(r.melhor).toBe(2);
  });
  it('sem dados devolve vazio, e com um dia só não há variação', () => {
    expect(evolucaoDePosicao([], 'a')).toEqual({
      pontos: [],
      variacao: null,
      melhor: null,
    });
    expect(evolucaoDePosicao([snap('2026-12-01', 'a', 4)], 'a').variacao).toBeNull();
  });
});

describe('linhasDoSnapshot', () => {
  it('ranqueia por progresso decrescente e preenche os campos', () => {
    const linhas = linhasDoSnapshot(
      [
        { salesperson_id: 'x', progress: 40, total_sales: 100, deals_count: 2 },
        {
          salesperson_id: 'y',
          progress: 90,
          total_sales: 500,
          deals_count: 5,
          score: 12,
        },
      ],
      's1',
      '2026-12-09'
    );
    expect(linhas.map(l => [l.salesperson_id, l.rank])).toEqual([
      ['y', 1],
      ['x', 2],
    ]);
    expect(linhas[0]).toMatchObject({
      season_id: 's1',
      snapshot_date: '2026-12-09',
      score: 12,
    });
    expect(linhas[1]!.score).toBeNull();
  });
});
