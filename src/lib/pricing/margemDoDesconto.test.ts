import { describe, expect, it } from 'vitest';
import { margemDoDesconto } from './margemDoDesconto';

describe('margemDoDesconto', () => {
  it('avisa abaixo de 2x o custo e cala exatamente em 2x', () => {
    expect(margemDoDesconto(1000, 450, 10)).toEqual({
      liquido: 900,
      margemValor: 450,
      margemPct: 50,
      abaixoDe2xCusto: false,
    });
    expect(margemDoDesconto(1000, 450, 11)?.abaixoDe2xCusto).toBe(true);
  });

  it('sem custo não afirma que a margem está boa', () => {
    expect(margemDoDesconto(1000, null, 10)?.abaixoDe2xCusto).toBeNull();
    expect(margemDoDesconto(1000, 0, 10)?.margemValor).toBeNull();
  });

  it('percentual inválido ou orçamento sem valor não calcula', () => {
    expect(margemDoDesconto(1000, 450, Number.NaN)).toBeNull();
    expect(margemDoDesconto(1000, 450, 101)).toBeNull();
    expect(margemDoDesconto(null, 450, 10)).toBeNull();
  });

  it('desconto de 100% não divide por zero', () => {
    expect(margemDoDesconto(1000, 450, 100)?.margemPct).toBeNull();
  });
});
