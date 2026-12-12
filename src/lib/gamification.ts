// Gamification utility functions
//
// Deriva da mesma tabela de niveis do hook de XP e do banco
// (`@/lib/xpLevels` -> seeds de `app_config`, regra de `award_sale_xp`).
// Antes existia aqui uma tabela propria (limiares e titulos diferentes), o que
// fazia o mesmo XP render "Nivel 3 / Praticante" nesta porta e
// "Nivel 3 / Promissor" na porta do hook, com um deles divergindo da premiacao.

import { LEVEL_INFO, LEVEL_THRESHOLDS, calculateLevelFromXP, getLevelInfo as getXpLevelInfo } from './xpLevels';

export interface LevelInfo {
  level: number;
  title: string;
  emoji: string;
  minXP: number;
  maxXP: number;
  progressPercent: number;
}

function buildLevel(level: number, progressPercent = 0): LevelInfo {
  const info = getXpLevelInfo(level);
  const minXP = LEVEL_THRESHOLDS[level - 1] ?? LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1] ?? 0;
  const maxXP = LEVEL_THRESHOLDS[level] ?? Infinity;
  return {
    level,
    title: info?.title ?? LEVEL_INFO[1]?.title ?? '',
    emoji: info?.emoji ?? LEVEL_INFO[1]?.emoji ?? '',
    minXP,
    maxXP,
    progressPercent,
  };
}

export function getLevelFromXP(totalXP: number): LevelInfo {
  const { level, progress } = calculateLevelFromXP(totalXP);
  return buildLevel(level, Math.min(progress, 100));
}

/** Get level info by level number. Returns LevelInfo without progressPercent. */
export function getLevelInfo(level: number): Omit<LevelInfo, 'progressPercent'> {
  const clampedLevel = Math.max(1, Math.min(level, LEVEL_THRESHOLDS.length));
  const { progressPercent: _progressPercent, ...info } = buildLevel(clampedLevel);
  return info;
}

export function getXPForNextLevel(totalXP: number): number {
  const currentLevel = getLevelFromXP(totalXP);
  if (!Number.isFinite(currentLevel.maxXP)) return 0;
  return Math.max(0, currentLevel.maxXP - totalXP);
}

export function formatXP(xp: number): string {
  if (xp >= 1000) {
    return `${(xp / 1000).toFixed(1)}k`;
  }
  return xp.toString();
}

/** Lista viva da configuracao atual (reflete `applyXpConfig`). */
export function getAllLevels(): LevelInfo[] {
  return LEVEL_THRESHOLDS.map((_, i) => buildLevel(i + 1));
}

/** Snapshot dos limiares iniciais; use `getAllLevels()` para a config viva. */
export const LEVELS: LevelInfo[] = getAllLevels();
