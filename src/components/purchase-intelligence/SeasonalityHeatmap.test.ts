import { describe, expect, it } from 'vitest';

import { multiplicadorDoPico } from './SeasonalityHeatmap';

describe('multiplicadorDoPico', () => {
  it('compara o pico com a média das células com venda', () => {
    // media = (100 + 200 + 300) / 3 = 200; pico = 300 => 1,5x
    const pico = multiplicadorDoPico({
      '1-1': { revenue: 100, deals: 1 },
      '1-2': { revenue: 200, deals: 2 },
      '1-3': { revenue: 300, deals: 3 },
    });
    expect(pico).toEqual({ multiplicador: 1.5, celulas: 3 });
  });

  it('ignora células sem receita na média', () => {
    const pico = multiplicadorDoPico({
      '1-1': { revenue: 0, deals: 0 },
      '1-2': { revenue: 100, deals: 1 },
      '1-3': { revenue: 300, deals: 3 },
    });
    expect(pico).toEqual({ multiplicador: 1.5, celulas: 2 });
  });

  it('arredonda para uma casa decimal', () => {
    // media = (10 + 10 + 100) / 3 = 40; 100 / 40 = 2,5
    const pico = multiplicadorDoPico({
      a: { revenue: 10, deals: 1 },
      b: { revenue: 10, deals: 1 },
      c: { revenue: 100, deals: 1 },
    });
    expect(pico?.multiplicador).toBe(2.5);
  });

  it('devolve null com uma única célula com venda', () => {
    expect(multiplicadorDoPico({ '1-1': { revenue: 500, deals: 2 } })).toBeNull();
  });

  it('devolve null com a matriz vazia', () => {
    expect(multiplicadorDoPico({})).toBeNull();
  });

  it('não devolve o 3.4x fixo que a tela afirmava', () => {
    const pico = multiplicadorDoPico({
      '1-1': { revenue: 1000, deals: 4 },
      '1-2': { revenue: 1000, deals: 4 },
    });
    expect(pico?.multiplicador).toBe(1);
  });
});
