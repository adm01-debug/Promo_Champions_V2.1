import { describe, it, expect, afterEach } from 'vitest';
import {
  LEVEL_THRESHOLDS,
  applyXpConfig,
  calculateLevelFromXP,
  getLevelInfo,
} from './xpLevels';
import {
  getLevelFromXP,
  getLevelInfo as getLevelInfoFromGamification,
} from './gamification';

const INITIAL_THRESHOLDS = [...LEVEL_THRESHOLDS];

afterEach(() => {
  applyXpConfig([{ key: 'xp.level_thresholds', value: [...INITIAL_THRESHOLDS] }]);
});

/**
 * Etapa 228: havia tres tabelas de nivel no cliente.
 *  - `useSalespersonXP` (limiares de `app_config`, a mesma regra de `award_sale_xp`);
 *  - `lib/gamification` (limiares e titulos proprios: 100/300/600... e "Praticante");
 *  - `GamifiedProfile` (500 XP fixos por nivel, `floor(xp/500)+1`).
 * O mesmo XP rendia niveis diferentes em telas diferentes. Estes casos provam a
 * convergencia para a tabela canonica do banco.
 */
describe('228 - porta unica de nivel', () => {
  it('limiares sao os do app_config (0, 100, 250, 500, ..., 75000)', () => {
    expect(LEVEL_THRESHOLDS).toHaveLength(20);
    expect(LEVEL_THRESHOLDS.slice(0, 5)).toEqual([0, 100, 250, 500, 850]);
    expect(LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1]).toBe(75000);
  });

  it('hook e lib/gamification concordam no mesmo XP', () => {
    for (const xp of [0, 99, 100, 249, 250, 499, 500, 1200, 19000, 50000, 75000]) {
      const fromHook = calculateLevelFromXP(xp).level;
      const fromLib = getLevelFromXP(xp).level;
      expect(fromLib, `XP ${xp}`).toBe(fromHook);
      expect(getLevelInfoFromGamification(fromLib).title, `titulo do XP ${xp}`).toBe(
        getLevelInfo(fromHook).title
      );
      expect(getLevelInfoFromGamification(fromLib).emoji).toBe(
        getLevelInfo(fromHook).emoji
      );
    }
  });

  it('titulos seguem app_config, nao a tabela antiga', () => {
    expect(calculateLevelFromXP(300).level).toBe(3);
    expect(getLevelInfo(3).title).toBe('Promissor');
    expect(getLevelFromXP(300).title).toBe('Promissor');
    expect(getLevelInfo(5).title).toBe('Habilidoso');
    expect(getLevelFromXP(75000).title).toBe('O Vendedor');
  });

  it('500 XP e nivel 4, nao nivel 2 do 500-linear do perfil', () => {
    expect(calculateLevelFromXP(500).level).toBe(4);
    expect(getLevelFromXP(500).level).toBe(4);
    expect(Math.floor(500 / 500) + 1).toBe(2); // formula antiga do GamifiedProfile
  });

  it('config viva alcanca as duas portas', () => {
    applyXpConfig([{ key: 'xp.level_thresholds', value: [0, 50, 120] }]);
    expect(calculateLevelFromXP(60).level).toBe(2);
    expect(getLevelFromXP(60).level).toBe(2);
    expect(calculateLevelFromXP(130).level).toBe(3);
    expect(getLevelFromXP(130).level).toBe(3);
    expect(getLevelFromXP(130).maxXP).toBe(Infinity);
  });
});
