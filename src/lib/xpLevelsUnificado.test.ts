import { describe, it, expect } from 'vitest';
import { getLevelFromXP, getLevelInfo, LEVELS } from './gamification';
import {
  LEVEL_THRESHOLDS,
  LEVEL_INFO,
  calculateLevelFromXP,
  getLevelInfo as getLevelInfoFonte,
} from './xpLevels';

const XPS = [
  0, 50, 99, 100, 200, 249, 250, 499, 500, 850, 1300, 1900, 5000, 14000, 30000, 75000,
  120000,
];

describe('etapa 228: uma unica tabela de nivel', () => {
  it('lib/gamification deriva os limites dos thresholds vivos', () => {
    expect(LEVELS.map(l => l.minXP)).toEqual([...LEVEL_THRESHOLDS]);
    expect(LEVELS[LEVELS.length - 1].maxXP).toBe(Infinity);
  });

  it('o nivel e o mesmo nas duas calculadoras, para todo XP da amostra', () => {
    for (const xp of XPS) {
      expect(getLevelFromXP(xp).level).toBe(calculateLevelFromXP(xp).level);
    }
  });

  it('o titulo e o mesmo nas duas fontes, para todos os niveis', () => {
    for (let n = 1; n <= LEVEL_THRESHOLDS.length; n++) {
      expect(getLevelInfo(n).title).toBe(getLevelInfoFonte(n).title);
      expect(getLevelInfo(n).emoji).toBe(getLevelInfoFonte(n).emoji);
    }
  });

  it('o titulo do selo vem de LEVEL_INFO, nao de tabela local', () => {
    expect(getLevelInfo(4).title).toBe(LEVEL_INFO[4].title);
    expect(getLevelInfo(20).title).toBe(LEVEL_INFO[20].title);
  });

  it('progresso usa a faixa real do nivel, nao 500 XP fixos', () => {
    // nivel 4 na fonte do banco cobre 500–850; 675 XP = 50% da faixa
    expect(getLevelFromXP(675).progressPercent).toBeCloseTo(50, 1);
    expect(calculateLevelFromXP(675).progress).toBeCloseTo(50, 1);
  });
});
