import { describe, it, expect } from 'vitest';
import { totalizarComissoes, type ComissaoParaTotal } from './comissoesTotais';

const c = (status: string, commission_amount: number | null): ComissaoParaTotal => ({
  status,
  commission_amount,
});

describe('totalizarComissoes', () => {
  it('soma o valor gravado pelo banco, nao recalcula percentual', () => {
    // base 1000 com 7% e commission_amount 42: se alguem recalcular, da 70.
    const t = totalizarComissoes([{ status: 'pending', commission_amount: 42 }]);
    expect(t.pending).toBe(42);
    expect(t.all).toBe(42);
  });

  it('cancelada nao entra em nenhum total', () => {
    const t = totalizarComissoes([c('pending', 100), c('cancelled', 500)]);
    expect(t.all).toBe(100);
    expect(t.pending).toBe(100);
  });

  it('separa pending, approved e paid', () => {
    const t = totalizarComissoes([c('pending', 10), c('approved', 20), c('paid', 30)]);
    expect(t).toEqual({ pending: 10, approved: 20, paid: 30, all: 60 });
  });

  it('valor nulo ou invalido nao quebra a soma', () => {
    const t = totalizarComissoes([c('pending', null), c('paid', 30)]);
    expect(t.all).toBe(30);
    expect(t.pending).toBe(0);
  });
});
