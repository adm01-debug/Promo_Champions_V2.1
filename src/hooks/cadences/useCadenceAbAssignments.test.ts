import { describe, expect, it } from 'vitest';
import { ultimoSnapshotPorCadencia } from './useCadenceAbAssignments';

describe('ultimoSnapshotPorCadencia', () => {
  it('mantém só o snapshot mais recente de cada cadência', () => {
    const mapa = ultimoSnapshotPorCadencia([
      {
        cadence_id: 'c1',
        click_rate: 5,
        bookings_count: 1,
        recorded_at: '2026-12-01T00:00:00Z',
      },
      {
        cadence_id: 'c1',
        click_rate: 9,
        bookings_count: 4,
        recorded_at: '2026-12-05T00:00:00Z',
      },
      {
        cadence_id: 'c2',
        click_rate: 2,
        bookings_count: 0,
        recorded_at: '2026-12-02T00:00:00Z',
      },
    ]);
    expect(mapa.get('c1')).toMatchObject({ click_rate: 9, bookings_count: 4 });
    expect(mapa.get('c2')).toMatchObject({ click_rate: 2 });
    expect(mapa.size).toBe(2);
  });

  it('lista vazia gera mapa vazio', () => {
    expect(ultimoSnapshotPorCadencia([]).size).toBe(0);
  });
});
