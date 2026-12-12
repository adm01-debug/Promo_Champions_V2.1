// Fonte unica dos niveis de XP do vendedor no cliente.
//
// Os valores abaixo espelham os seeds de `public.app_config`
// (`xp.level_thresholds`, `xp.level_info`, `xp.rewards`) e a regra aplicada por
// `award_sale_xp` no banco: o nivel e a posicao do maior threshold alcancado.
// `applyXpConfig` muta as constantes in-place para que todo consumidor
// (calculateLevelFromXP / getLevelInfo / XP_REWARDS) use a configuracao viva.
// Nao importe React nem o client do Supabase aqui: este modulo precisa ser puro.

export interface LevelInfoEntry {
  title: string;
  color: string;
  emoji: string;
}

// XP thresholds per level (exponential growth)
export const LEVEL_THRESHOLDS: number[] = [
  0, // Level 1: 0 XP
  100, // Level 2: 100 XP
  250, // Level 3: 250 XP
  500, // Level 4: 500 XP
  850, // Level 5: 850 XP
  1300, // Level 6: 1300 XP
  1900, // Level 7: 1900 XP
  2700, // Level 8: 2700 XP
  3700, // Level 9: 3700 XP
  5000, // Level 10: 5000 XP
  6500, // Level 11: 6500 XP
  8500, // Level 12: 8500 XP
  11000, // Level 13: 11000 XP
  14000, // Level 14: 14000 XP
  18000, // Level 15: 18000 XP
  23000, // Level 16: 23000 XP
  30000, // Level 17: 30000 XP
  40000, // Level 18: 40000 XP
  55000, // Level 19: 55000 XP
  75000, // Level 20: 75000 XP (Max)
];

// Level titles and colors
export const LEVEL_INFO: Record<number, LevelInfoEntry> = {
  1: { title: 'Iniciante', color: 'from-gray-400 to-gray-500', emoji: '🌱' },
  2: { title: 'Aprendiz', color: 'from-gray-500 to-gray-600', emoji: '📚' },
  3: { title: 'Promissor', color: 'from-green-400 to-green-500', emoji: '⭐' },
  4: { title: 'Competente', color: 'from-green-500 to-green-600', emoji: '💪' },
  5: { title: 'Habilidoso', color: 'from-blue-400 to-blue-500', emoji: '🎯' },
  6: { title: 'Experiente', color: 'from-blue-500 to-blue-600', emoji: '🔥' },
  7: { title: 'Avancado', color: 'from-purple-400 to-purple-500', emoji: '⚡' },
  8: { title: 'Expert', color: 'from-purple-500 to-purple-600', emoji: '🏅' },
  9: { title: 'Mestre', color: 'from-amber-400 to-amber-500', emoji: '👑' },
  10: { title: 'Grao-Mestre', color: 'from-amber-500 to-amber-600', emoji: '🎖' },
  11: { title: 'Campeao', color: 'from-orange-400 to-orange-500', emoji: '🏆' },
  12: { title: 'Lendario', color: 'from-orange-500 to-red-500', emoji: '🌟' },
  13: { title: 'Epico', color: 'from-red-400 to-red-500', emoji: '💎' },
  14: { title: 'Mitico', color: 'from-red-500 to-pink-500', emoji: '🔮' },
  15: { title: 'Imortal', color: 'from-pink-400 to-purple-500', emoji: '⚔' },
  16: { title: 'Divino', color: 'from-purple-500 to-indigo-500', emoji: '👼' },
  17: { title: 'Celestial', color: 'from-indigo-400 to-blue-500', emoji: '✨' },
  18: { title: 'Supremo', color: 'from-blue-500 to-cyan-500', emoji: '🌈' },
  19: { title: 'Transcendente', color: 'from-cyan-400 to-teal-500', emoji: '🚀' },
  20: { title: 'O Vendedor', color: 'from-yellow-400 to-amber-500', emoji: '👑' },
};

// XP rewards configuration
export const XP_REWARDS = {
  SALE_PER_1000: 10, // 10 XP per R$1000 in sales
  DAILY_GOAL: 25, // 25 XP for hitting daily activity goal
  STREAK_3_DAYS: 50, // 50 XP for 3-day streak
  STREAK_5_DAYS: 100, // 100 XP for 5-day streak
  STREAK_7_DAYS: 200, // 200 XP for 7-day streak
  STREAK_10_DAYS: 500, // 500 XP for 10-day streak
  STREAK_15_DAYS: 1000, // 1000 XP for 15-day streak
  NEW_RECORD: 250, // 250 XP for breaking personal record
};

export function calculateLevelFromXP(totalXP: number): {
  level: number;
  xpInLevel: number;
  xpToNext: number;
  progress: number;
} {
  let level = 1;

  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVEL_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }

  const currentLevelXP = LEVEL_THRESHOLDS[level - 1] || 0;
  const nextLevelXP =
    LEVEL_THRESHOLDS[level] || LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  const xpInLevel = totalXP - currentLevelXP;
  const xpToNext = nextLevelXP - currentLevelXP;
  const progress = level >= LEVEL_THRESHOLDS.length ? 100 : (xpInLevel / xpToNext) * 100;

  return { level, xpInLevel, xpToNext, progress };
}

export function getLevelInfo(level: number): LevelInfoEntry {
  const maxLevel = LEVEL_THRESHOLDS.length;
  return LEVEL_INFO[Math.min(level, maxLevel)] || LEVEL_INFO[1];
}

// -- Config dinamica (public.app_config) -------------------------------------
const XP_CONFIG_KEYS = ['xp.level_thresholds', 'xp.level_info', 'xp.rewards'] as const;

export interface AppConfigRow {
  key: string;
  value: unknown;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function applyLevelThresholds(value: unknown) {
  if (!Array.isArray(value)) return;
  const thresholds = value.filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v)
  );
  if (thresholds.length > 0) {
    LEVEL_THRESHOLDS.splice(0, LEVEL_THRESHOLDS.length, ...thresholds);
  }
}

function applyLevelInfo(value: unknown) {
  if (!isPlainObject(value)) return;
  const entries = value as Record<
    string,
    { title?: string; color?: string; emoji?: string }
  >;
  for (const [lvl, info] of Object.entries(entries)) {
    const n = Number(lvl);
    if (!Number.isInteger(n) || n < 1 || !info || typeof info !== 'object') continue;
    LEVEL_INFO[n] = {
      title: info.title ?? LEVEL_INFO[n]?.title ?? '',
      color: info.color ?? LEVEL_INFO[n]?.color ?? '',
      emoji: info.emoji ?? LEVEL_INFO[n]?.emoji ?? '',
    };
  }
}

function applyXpRewards(value: unknown) {
  if (!isPlainObject(value)) return;
  Object.assign(XP_REWARDS, value);
}

const XP_CONFIG_APPLIERS: Record<(typeof XP_CONFIG_KEYS)[number], (v: unknown) => void> = {
  'xp.level_thresholds': applyLevelThresholds,
  'xp.level_info': applyLevelInfo,
  'xp.rewards': applyXpRewards,
};

export { XP_CONFIG_KEYS };

export function applyXpConfig(rows: AppConfigRow[]): void {
  for (const row of rows) {
    XP_CONFIG_APPLIERS[row.key as (typeof XP_CONFIG_KEYS)[number]]?.(row.value);
  }
}
