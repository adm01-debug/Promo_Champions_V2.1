import { describe, it, expect } from 'vitest';
import { acharPremioSorteado, type PrizeSlice } from './usePrizeWheel';

const roda: PrizeSlice[] = [
  { id: 'a', label: '+50 XP', type: 'xp', value: 50, color: '#3B82F6', probability: 25 },
  {
    id: 'b',
    label: '2x XP 1h',
    type: 'power_up',
    value: 2,
    color: '#F59E0B',
    probability: 15,
  },
  {
    id: 'c',
    label: 'Badge 🔥',
    type: 'badge',
    value: 1,
    color: '#EF4444',
    probability: 10,
  },
];

const resultado = (over: Partial<Parameters<typeof acharPremioSorteado>[1]> = {}) => ({
  prize_index: 1,
  prize_type: 'power_up',
  prize_value: 2,
  prize_label: '2x XP 1h',
  ...over,
});

describe('acharPremioSorteado', () => {
  it('usa o índice do servidor quando ele confere com o prêmio', () => {
    expect(acharPremioSorteado(roda, resultado())).toEqual({
      prizeIndex: 1,
      prize: roda[1],
    });
  });

  it('se a roda mudou, acha o prêmio por rótulo, tipo e valor', () => {
    const reordenada = [roda[2]!, roda[0]!, roda[1]!];
    expect(acharPremioSorteado(reordenada, resultado())).toEqual({
      prizeIndex: 2,
      prize: roda[1],
    });
  });

  it('índice nulo (prêmio já fora da roda do servidor) cai na busca por conteúdo', () => {
    expect(acharPremioSorteado(roda, resultado({ prize_index: null }))).toEqual({
      prizeIndex: 1,
      prize: roda[1],
    });
  });

  it('devolve null quando o prêmio não está na roda carregada', () => {
    expect(
      acharPremioSorteado(
        roda,
        resultado({ prize_label: '+999 XP', prize_type: 'xp', prize_value: 999 })
      )
    ).toBeNull();
    expect(acharPremioSorteado([], resultado())).toBeNull();
  });

  it('não aceita índice com prêmio diferente do que o servidor anunciou', () => {
    expect(acharPremioSorteado(roda, resultado({ prize_index: 0 }))).toEqual({
      prizeIndex: 1,
      prize: roda[1],
    });
  });
});
