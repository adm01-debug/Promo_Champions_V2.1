import { describe, it, expect } from 'vitest';
import { mapearTerritorio, type TerritoryRow } from './useTerritories';

const linha = (over: Partial<TerritoryRow> = {}): TerritoryRow => ({
  id: 't1',
  name: 'Canecas',
  current_owner_id: 'v1',
  total_deals: 3,
  total_revenue: 1500,
  conquered_at: '2026-11-02T10:00:00Z',
  salespeople: { id: 'v1', name: 'Ana', avatar_url: null },
  ...over,
});

describe('mapearTerritorio', () => {
  it('expoe territories.name como territory_name da tela', () => {
    expect(mapearTerritorio(linha()).territory_name).toBe('Canecas');
  });

  it('zera metrica nula em vez de renderizar null no cartao', () => {
    const t = mapearTerritorio(linha({ total_deals: null, total_revenue: null }));
    expect(t.total_deals).toBe(0);
    expect(t.total_revenue).toBe(0);
  });

  it('territorio sem dono vira owner null e nao undefined', () => {
    const t = mapearTerritorio(linha({ current_owner_id: null, salespeople: null }));
    expect(t.owner).toBeNull();
    expect(t.current_owner_id).toBeNull();
  });

  it('preserva o id da tabela canonica, que e o que o historico filtra', () => {
    expect(mapearTerritorio(linha({ id: 'abc' })).id).toBe('abc');
  });
});
