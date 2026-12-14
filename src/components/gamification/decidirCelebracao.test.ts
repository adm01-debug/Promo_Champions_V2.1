import { describe, it, expect } from 'vitest';
import {
  MARCOS_DE_STREAK,
  decidirGanhoDeXP,
  decidirLevelUp,
  decidirMarcoDeStreak,
} from './decidirCelebracao';

/** Nível simples para o teste: 1 nível a cada 100 XP, começando no 1. */
const nivel = (xp: number) => Math.floor(xp / 100) + 1;

describe('decidirLevelUp', () => {
  it('celebra quando o nivel realmente sobe', () => {
    expect(
      decidirLevelUp(
        { total_xp: 90, salesperson_id: 'v1' },
        { total_xp: 110, salesperson_id: 'v1' },
        nivel
      )
    ).toEqual({ salespersonId: 'v1', nivel: 2 });
  });

  it('NAO celebra quando ganha XP sem trocar de nivel', () => {
    expect(
      decidirLevelUp(
        { total_xp: 10, salesperson_id: 'v1' },
        { total_xp: 50, salesperson_id: 'v1' },
        nivel
      )
    ).toBeNull();
  });

  it('NAO celebra quando falta o XP antigo — o caso do REPLICA IDENTITY default', () => {
    // Era aqui que o bug vivia: `?? 0` virava "nivel 1 antes" e celebrava sempre.
    expect(
      decidirLevelUp(
        { salesperson_id: 'v1' },
        { total_xp: 5000, salesperson_id: 'v1' },
        nivel
      )
    ).toBeNull();
    expect(
      decidirLevelUp(
        { total_xp: null, salesperson_id: 'v1' },
        { total_xp: 5000, salesperson_id: 'v1' },
        nivel
      )
    ).toBeNull();
  });

  it('NAO celebra quando falta o XP novo', () => {
    expect(
      decidirLevelUp(
        { total_xp: 10, salesperson_id: 'v1' },
        { salesperson_id: 'v1' },
        nivel
      )
    ).toBeNull();
  });

  it('NAO celebra quando o XP cai (correcao manual, estorno)', () => {
    expect(
      decidirLevelUp(
        { total_xp: 500, salesperson_id: 'v1' },
        { total_xp: 50, salesperson_id: 'v1' },
        nivel
      )
    ).toBeNull();
  });

  it('NAO celebra com XP igual', () => {
    expect(
      decidirLevelUp(
        { total_xp: 100, salesperson_id: 'v1' },
        { total_xp: 100, salesperson_id: 'v1' },
        nivel
      )
    ).toBeNull();
  });

  it('NAO celebra sem saber de quem e', () => {
    expect(decidirLevelUp({ total_xp: 90 }, { total_xp: 110 }, nivel)).toBeNull();
  });

  it('payload nulo nao quebra', () => {
    expect(
      decidirLevelUp(null, { total_xp: 110, salesperson_id: 'v1' }, nivel)
    ).toBeNull();
    expect(
      decidirLevelUp({ total_xp: 10, salesperson_id: 'v1' }, null, nivel)
    ).toBeNull();
    expect(decidirLevelUp(undefined, undefined, nivel)).toBeNull();
  });

  it('salto de varios niveis celebra o nivel final', () => {
    expect(
      decidirLevelUp(
        { total_xp: 0, salesperson_id: 'v1' },
        { total_xp: 450, salesperson_id: 'v1' },
        nivel
      )?.nivel
    ).toBe(5);
  });
});

describe('decidirMarcoDeStreak', () => {
  it('os marcos estao do maior para o menor', () => {
    const dias = MARCOS_DE_STREAK.map(m => m.dias);
    expect(dias).toEqual([...dias].sort((a, b) => b - a));
  });

  it('celebra ao cruzar o marco', () => {
    const r = decidirMarcoDeStreak(
      { current_streak: 2, salesperson_id: 'v1' },
      { current_streak: 3, salesperson_id: 'v1' }
    );
    expect(r?.dias).toBe(3);
    expect(r?.marco.titulo).toBe('Iniciante Dedicado');
  });

  it('NAO recelebra marco ja passado', () => {
    // Quem esta em 10 dias e faz mais uma venda nao recelebra 3 nem 7.
    expect(
      decidirMarcoDeStreak(
        { current_streak: 10, salesperson_id: 'v1' },
        { current_streak: 11, salesperson_id: 'v1' }
      )
    ).toBeNull();
  });

  it('pula para o maior marco cruzado de uma vez', () => {
    const r = decidirMarcoDeStreak(
      { current_streak: 1, salesperson_id: 'v1' },
      { current_streak: 30, salesperson_id: 'v1' }
    );
    expect(r?.marco.dias).toBe(30);
  });

  it('NAO celebra quando a sequencia quebra', () => {
    expect(
      decidirMarcoDeStreak(
        { current_streak: 10, salesperson_id: 'v1' },
        { current_streak: 1, salesperson_id: 'v1' }
      )
    ).toBeNull();
  });

  it('NAO celebra sem o valor antigo', () => {
    expect(
      decidirMarcoDeStreak(
        { salesperson_id: 'v1' },
        { current_streak: 7, salesperson_id: 'v1' }
      )
    ).toBeNull();
  });
});

describe('decidirGanhoDeXP', () => {
  it('devolve o ganho quando o XP sobe', () => {
    expect(
      decidirGanhoDeXP(
        { total_xp: 100, salesperson_id: 'v1' },
        { total_xp: 115, salesperson_id: 'v1' }
      )
    ).toEqual({ salespersonId: 'v1', xp: 15 });
  });

  it('NAO avisa sem o XP antigo (REPLICA IDENTITY default manda so a PK)', () => {
    expect(
      decidirGanhoDeXP({ salesperson_id: 'v1' }, { total_xp: 115, salesperson_id: 'v1' })
    ).toBeNull();
  });

  it('NAO avisa quando o XP nao sobe', () => {
    expect(
      decidirGanhoDeXP(
        { total_xp: 115, salesperson_id: 'v1' },
        { total_xp: 115, salesperson_id: 'v1' }
      )
    ).toBeNull();
    expect(
      decidirGanhoDeXP(
        { total_xp: 115, salesperson_id: 'v1' },
        { total_xp: 90, salesperson_id: 'v1' }
      )
    ).toBeNull();
  });

  it('NAO avisa sem vendedor identificado', () => {
    expect(decidirGanhoDeXP({ total_xp: 1 }, { total_xp: 5 })).toBeNull();
  });
});
