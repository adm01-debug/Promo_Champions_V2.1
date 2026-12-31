// Gamification utility functions
//
// Etapa 228 (A-133): as faixas de nivel viviam aqui duplicadas (0/100/300/600...)
// e divergiam das faixas que o banco usa para liga e premiacao
// (`public.app_config.xp.level_thresholds`, aplicadas por
// `award_bonus_if_eligible`). Agora tudo deriva de `src/lib/xpLevels.ts`, que
// acompanha a configuracao viva carregada por `useSalespersonXP`.

import { LEVEL_INFO, LEVEL_THRESHOLDS } from '@/lib/xpLevels';

interface LevelInfo {
  level: number;
  title: string;
  emoji: string;
  minXP: number;
  maxXP: number;
  progressPercent: number;
}

type LevelBase = Omit<LevelInfo, 'progressPercent'>;

let ultimosThresholds: number[] | null = null;

/** Recalcula `LEVELS` quando a configuracao viva de thresholds muda. */
export function refreshLevels(): void {
  const mesmos =
    ultimosThresholds !== null &&
    ultimosThresholds.length === LEVEL_THRESHOLDS.length &&
    ultimosThresholds.every((v, i) => v === LEVEL_THRESHOLDS[i]);
  if (mesmos) return;

  ultimosThresholds = [...LEVEL_THRESHOLDS];
  const levels: LevelBase[] = LEVEL_THRESHOLDS.map((minXP, i) => ({
    level: i + 1,
    title: LEVEL_INFO[i + 1]?.title ?? '',
    emoji: LEVEL_INFO[i + 1]?.emoji ?? '',
    minXP,
    maxXP: LEVEL_THRESHOLDS[i + 1] ?? Infinity,
  }));
  LEVELS.splice(0, LEVELS.length, ...levels);
}

/** Niveis atuais (identidade estavel; o conteudo acompanha a config viva). */
export const LEVELS: LevelBase[] = [];
refreshLevels();

export function getLevelFromXP(totalXP: number): LevelInfo {
  refreshLevels();
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVELS[i].minXP) {
      const level = LEVELS[i];
      const xpInLevel = totalXP - level.minXP;
      const levelRange = level.maxXP - level.minXP;
      // No nível máximo `maxXP` é Infinity: não há faixa a percorrer.
      const progressPercent = Number.isFinite(levelRange)
        ? Math.min((xpInLevel / levelRange) * 100, 100)
        : 100;

      return {
        ...level,
        progressPercent,
      };
    }
  }

  return {
    ...LEVELS[0],
    progressPercent: 0,
  };
}

/** Get level info by level number. Returns LevelInfo without progressPercent. */
export function getLevelInfo(level: number): LevelBase {
  refreshLevels();
  const clampedLevel = Math.max(1, Math.min(level, LEVELS.length));
  const info = LEVELS[clampedLevel - 1];
  return {
    level: info.level,
    title: info.title,
    emoji: info.emoji,
    minXP: info.minXP,
    maxXP: info.maxXP,
  };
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
