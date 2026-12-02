import { describe, expect, it } from 'vitest';
import {
  destaqueDeGanho,
  percentual,
  projecaoDeMelhoria,
  vulnerabilidade,
  type EntradaDeInsights,
} from './winLossInsights';

/**
 * O que estes testes protegem
 *
 * A lateral de /win-loss-analysis trazia três frases com números escritos à
 * mão ("70% das vitórias deste mês", "Player Y (30% dos casos)", "o Win Rate
 * subirá para 68%"), ao lado de gráficos de dado real. O vendedor não tinha
 * como distinguir um do outro.
 *
 * Agora os números saem do dado medido — e o que estes testes travam é
 * justamente o contrário do que havia: sem dado, **nenhum número**.
 */

const base: EntradaDeInsights = {
  totalWins: 10,
  totalLosses: 10,
  winRate: 50,
  topWinReasons: [
    { reason: 'Rapidez na resposta', count: 7 },
    { reason: 'Preço', count: 3 },
  ],
  topLossReasons: [
    { reason: 'Preço', count: 6 },
    { reason: 'Prazo', count: 4 },
  ],
};

const vazio: EntradaDeInsights = {
  totalWins: 0,
  totalLosses: 0,
  winRate: 0,
  topWinReasons: [],
  topLossReasons: [],
};

describe('percentual', () => {
  it('arredonda para inteiro', () => {
    expect(percentual(7, 10)).toBe(70);
    expect(percentual(1, 3)).toBe(33);
    expect(percentual(2, 3)).toBe(67);
  });

  it('não divide por zero nem devolve NaN', () => {
    expect(percentual(5, 0)).toBe(0);
    expect(percentual(0, 0)).toBe(0);
    expect(percentual(Number.NaN, 10)).toBe(0);
  });
});

describe('destaque de ganho', () => {
  it('usa o motivo mais citado e o peso dele nas vitórias', () => {
    expect(destaqueDeGanho(base)).toEqual({
      motivo: 'Rapidez na resposta',
      percentual: 70,
      ocorrencias: 7,
    });
  });

  it('sem vitória registrada não devolve motivo nem número', () => {
    expect(destaqueDeGanho(vazio)).toEqual({
      motivo: null,
      percentual: 0,
      ocorrencias: 0,
    });
  });

  it('motivo contado sem total de vitórias não inventa percentual', () => {
    expect(
      destaqueDeGanho({ ...vazio, topWinReasons: [{ reason: 'X', count: 3 }] })
    ).toEqual({
      motivo: null,
      percentual: 0,
      ocorrencias: 0,
    });
  });
});

describe('vulnerabilidade', () => {
  it('usa o motivo mais citado nas perdas', () => {
    expect(vulnerabilidade(base)).toEqual({
      motivo: 'Preço',
      percentual: 60,
      ocorrencias: 6,
    });
  });

  it('sem perda registrada não devolve motivo', () => {
    expect(vulnerabilidade(vazio).motivo).toBeNull();
  });
});

describe('projeção de melhoria', () => {
  it('recalcula o win rate recuperando parte das perdas do motivo principal', () => {
    // 6 perdas por Preço, 10% = 0,6 → floor = 0 negócio: não dá para simular.
    expect(projecaoDeMelhoria(base).winRateProjetado).toBeNull();

    // Com 30 perdas por Preço, 10% = 3 negócios: 10 ganhos + 3 de 50 = 26%.
    const maior = {
      ...base,
      totalLosses: 40,
      winRate: 20,
      topLossReasons: [{ reason: 'Preço', count: 30 }],
    };
    const p = projecaoDeMelhoria(maior);
    expect(p.negociosRecuperados).toBe(3);
    expect(p.winRateAtual).toBe(20);
    expect(p.winRateProjetado).toBe(26);
    expect(p.motivo).toBe('Preço');
  });

  it('não arredonda negócio para cima (meio negócio não existe)', () => {
    const p = projecaoDeMelhoria({
      ...base,
      topLossReasons: [{ reason: 'Preço', count: 19 }],
    });
    expect(p.negociosRecuperados).toBe(1);
  });

  it('sem perda com motivo não simula nada', () => {
    const p = projecaoDeMelhoria(vazio);
    expect(p.winRateProjetado).toBeNull();
    expect(p.motivo).toBeNull();
    expect(p.negociosRecuperados).toBe(0);
  });

  it('redução zero ou negativa não gera projeção', () => {
    expect(projecaoDeMelhoria(base, 0).winRateProjetado).toBeNull();
    expect(projecaoDeMelhoria(base, -0.5).winRateProjetado).toBeNull();
  });
});
