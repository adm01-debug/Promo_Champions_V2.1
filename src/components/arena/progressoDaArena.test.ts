import { describe, expect, it } from 'vitest';

import { nivelDoVendedor, xpNoNivel, xpParaProximoNivel } from './progressoDaArena';

describe('nivelDoVendedor', () => {
  it('comeca no nivel 1 sem progresso', () => {
    expect(nivelDoVendedor(0)).toBe(1);
  });

  it('sobe de nivel a cada 10% de progresso', () => {
    expect(nivelDoVendedor(9.9)).toBe(1);
    expect(nivelDoVendedor(10)).toBe(2);
    expect(nivelDoVendedor(85)).toBe(9);
  });

  it('trata progresso invalido como zero em vez de NaN', () => {
    expect(nivelDoVendedor(Number.NaN)).toBe(1);
    expect(nivelDoVendedor(-30)).toBe(1);
  });
});

describe('xpNoNivel', () => {
  it('devolve o quanto andou dentro do nivel', () => {
    expect(xpNoNivel(85)).toBe(50);
    expect(xpNoNivel(30)).toBe(0);
  });

  it('nunca passa de 100', () => {
    expect(xpNoNivel(99.9)).toBeLessThan(100);
    expect(xpNoNivel(120)).toBe(0);
  });
});

describe('xpParaProximoNivel', () => {
  it('fecha 100 XP somado ao XP do nivel', () => {
    for (const progresso of [0, 7.5, 30, 85, 99]) {
      expect(xpNoNivel(progresso) + xpParaProximoNivel(progresso)).toBe(100);
    }
  });

  it('nao devolve os 125 XP fixos da maquete', () => {
    expect(xpParaProximoNivel(85)).toBe(50);
    expect(xpParaProximoNivel(0)).toBe(100);
    expect(xpParaProximoNivel(92)).toBe(80);
  });
});
