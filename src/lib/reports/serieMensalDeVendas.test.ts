import { describe, expect, it } from 'vitest';
import { montarSerieMensal, rotuloDoMes, totalizarSerie } from './serieMensalDeVendas';

const linha = (
  month: string,
  revenue: number | null,
  won: number | null,
  lost: number
) => ({
  month,
  revenue,
  deals: (won ?? 0) + lost,
  won_deals: won,
  lost_deals: lost,
});

describe('rotuloDoMes', () => {
  it('formata YYYY-MM e preserva valor inesperado', () => {
    expect(rotuloDoMes('2026-03')).toBe('mar/26');
    expect(rotuloDoMes('2026-13')).toBe('2026-13');
    expect(rotuloDoMes('xx')).toBe('xx');
  });
});

describe('montarSerieMensal', () => {
  it('ordena por mês, limita à janela e calcula taxa de ganho', () => {
    const serie = montarSerieMensal(
      [
        linha('2026-03', 3000, 3, 1),
        linha('2026-01', 1000, 1, 0),
        linha('2026-02', null, null, 0),
      ],
      2
    );
    expect(serie.map(p => p.month)).toEqual(['2026-02', '2026-03']);
    expect(serie[0]).toMatchObject({ receita: 0, ganhos: 0, taxaDeGanho: null });
    expect(serie[1]).toMatchObject({ receita: 3000, taxaDeGanho: 75 });
  });
});

describe('totalizarSerie', () => {
  it('soma receita e recalcula a taxa sobre os totais', () => {
    const t = totalizarSerie(
      montarSerieMensal([linha('2026-01', 100, 1, 1), linha('2026-02', 200, 3, 0)])
    );
    expect(t).toEqual({ receita: 300, ganhos: 4, perdidos: 1, taxaDeGanho: 80 });
  });

  it('série vazia não divide por zero', () => {
    expect(totalizarSerie([]).taxaDeGanho).toBeNull();
  });
});
