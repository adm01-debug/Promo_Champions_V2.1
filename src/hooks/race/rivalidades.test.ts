import { describe, expect, it } from 'vitest';
import { rivalidadePorVendedor, type ParDeRivalidade } from './rivalidades';

function par(p: Partial<ParDeRivalidade>): ParDeRivalidade {
  return {
    rival_a: 'ana',
    rival_b: 'bruno',
    swap_count: 4,
    last_swap_at: '2026-12-01T10:00:00Z',
    ...p,
  };
}

describe('rivalidadePorVendedor', () => {
  it('um par vale para os dois lados', () => {
    const m = rivalidadePorVendedor([par({})]);
    expect(m.get('ana')).toEqual({
      rivalId: 'bruno',
      swapCount: 4,
      lastSwapAt: '2026-12-01T10:00:00Z',
    });
    expect(m.get('bruno')?.rivalId).toBe('ana');
  });

  it('para cada vendedor fica a disputa mais acirrada', () => {
    const m = rivalidadePorVendedor([
      par({ rival_a: 'ana', rival_b: 'bruno', swap_count: 3 }),
      par({ rival_a: 'ana', rival_b: 'carla', swap_count: 9 }),
    ]);
    expect(m.get('ana')).toMatchObject({ rivalId: 'carla', swapCount: 9 });
    expect(m.get('bruno')?.rivalId).toBe('ana');
    expect(m.get('carla')?.rivalId).toBe('ana');
  });

  it('empate na contagem decide pela ultrapassagem mais recente', () => {
    const m = rivalidadePorVendedor([
      par({
        rival_a: 'ana',
        rival_b: 'bruno',
        swap_count: 5,
        last_swap_at: '2026-11-01T10:00:00Z',
      }),
      par({
        rival_a: 'ana',
        rival_b: 'carla',
        swap_count: 5,
        last_swap_at: '2026-12-05T10:00:00Z',
      }),
    ]);
    expect(m.get('ana')?.rivalId).toBe('carla');
  });

  it('linha incompleta da view nao entra', () => {
    const m = rivalidadePorVendedor([
      par({ rival_a: null }),
      par({ rival_b: null }),
      par({ rival_a: 'ana', rival_b: 'ana' }),
      par({ rival_a: 'dora', rival_b: 'elias', swap_count: null }),
      par({ rival_a: 'fabio', rival_b: 'gina', swap_count: 0 }),
    ]);
    expect(m.size).toBe(0);
  });

  it('sem rivalidade nenhuma devolve mapa vazio', () => {
    expect(rivalidadePorVendedor([]).size).toBe(0);
  });

  it('data ausente no empate nao quebra a escolha', () => {
    const m = rivalidadePorVendedor([
      par({ rival_a: 'ana', rival_b: 'bruno', swap_count: 5, last_swap_at: null }),
      par({
        rival_a: 'ana',
        rival_b: 'carla',
        swap_count: 5,
        last_swap_at: '2026-10-01T10:00:00Z',
      }),
    ]);
    expect(m.get('ana')?.rivalId).toBe('carla');
  });
});
