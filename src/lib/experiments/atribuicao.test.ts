import { describe, expect, it } from 'vitest';
import {
  escolherVariante,
  hashEstavel,
  resumirDistribuicao,
  type VarianteExperimento,
} from './atribuicao';

const variantes: VarianteExperimento[] = [
  { id: 'v-a', nome: 'Controle', peso: 70 },
  { id: 'v-b', nome: 'Novo', peso: 30 },
];

describe('hashEstavel', () => {
  it('é determinístico e sem sinal', () => {
    expect(hashEstavel('exp:user')).toBe(hashEstavel('exp:user'));
    expect(hashEstavel('exp:user')).not.toBe(hashEstavel('exp:user2'));
    expect(hashEstavel('abc')).toBeGreaterThanOrEqual(0);
  });
});

describe('escolherVariante', () => {
  it('o mesmo usuário cai sempre na mesma variante, mesmo com a lista embaralhada', () => {
    const a = escolherVariante('exp-1', 'user-1', variantes);
    const b = escolherVariante('exp-1', 'user-1', [...variantes].reverse());
    expect(a).not.toBeNull();
    expect(b?.id).toBe(a?.id);
  });

  it('respeita os pesos numa população grande (70/30 ± 3pp)', () => {
    const total = 5000;
    let controle = 0;
    for (let i = 0; i < total; i++) {
      if (escolherVariante('exp-1', `user-${i}`, variantes)?.id === 'v-a') controle++;
    }
    const pct = (controle / total) * 100;
    expect(pct).toBeGreaterThan(67);
    expect(pct).toBeLessThan(73);
  });

  it('experimentos diferentes sorteiam de forma independente', () => {
    let iguais = 0;
    const meio: VarianteExperimento[] = [
      { id: 'a', nome: 'A', peso: 1 },
      { id: 'b', nome: 'B', peso: 1 },
    ];
    for (let i = 0; i < 1000; i++) {
      const x = escolherVariante('exp-1', `u${i}`, meio)?.id;
      const y = escolherVariante('exp-2', `u${i}`, meio)?.id;
      if (x === y) iguais++;
    }
    expect(iguais).toBeGreaterThan(400);
    expect(iguais).toBeLessThan(600);
  });

  it('ignora variantes com peso zero ou inválido e devolve null sem variante elegível', () => {
    const so: VarianteExperimento[] = [
      { id: 'a', nome: 'A', peso: 0 },
      { id: 'b', nome: 'B', peso: 5 },
      { id: 'c', nome: 'C', peso: Number.NaN },
    ];
    for (let i = 0; i < 50; i++) {
      expect(escolherVariante('e', `u${i}`, so)?.id).toBe('b');
    }
    expect(escolherVariante('e', 'u', [])).toBeNull();
    expect(escolherVariante('e', 'u', [{ id: 'a', nome: 'A', peso: 0 }])).toBeNull();
  });
});

describe('resumirDistribuicao', () => {
  it('compara esperado e real e marca o desvio', () => {
    const r = resumirDistribuicao(variantes, [
      { variantId: 'v-a' },
      { variantId: 'v-a' },
      { variantId: 'v-b' },
      { variantId: 'v-b' },
    ]);
    expect(r.totalAtribuidos).toBe(4);
    expect(r.linhas[0]).toMatchObject({ esperadoPct: 70, realPct: 50, desvioPp: -20 });
    expect(r.linhas[1]).toMatchObject({ esperadoPct: 30, realPct: 50, desvioPp: 20 });
  });

  it('sem atribuições, zera tudo e não divide por zero', () => {
    const r = resumirDistribuicao(variantes, []);
    expect(r.totalAtribuidos).toBe(0);
    expect(r.linhas.every(l => l.realPct === 0 && l.atribuidos === 0)).toBe(true);
  });

  it('conta atribuições de variante removida como órfãs', () => {
    const r = resumirDistribuicao(variantes, [
      { variantId: 'v-a' },
      { variantId: 'v-x' },
    ]);
    expect(r.orfas).toBe(1);
    expect(r.totalAtribuidos).toBe(1);
  });
});
