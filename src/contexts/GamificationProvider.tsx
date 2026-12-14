import { useCallback, useMemo, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { gamifiedToast } from '@/components/ui/gamified-toast';
import {
  GamificationContext,
  type GamificationContextType,
} from '@/contexts/GamificationContext';

const CHAVES_DE_PROGRESSO = [
  ['salesperson-xp'],
  ['all-salespeople-xp'],
  ['daily-challenges'],
  ['daily-challenges-with-progress'],
] as const;

export function GamificationProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const invalidarProgresso = useCallback(() => {
    for (const queryKey of CHAVES_DE_PROGRESSO) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }, [queryClient]);

  const valor = useMemo<GamificationContextType>(
    () => ({
      toast: gamifiedToast,
      celebrateLevelUp: (previousLevel, newLevel, rewards) => {
        if (!Number.isFinite(newLevel) || newLevel <= previousLevel) return;
        gamifiedToast.levelUp(newLevel);
        const titulo = rewards?.title ?? rewards?.badge;
        if (titulo) gamifiedToast.reward(titulo);
        invalidarProgresso();
      },
      rewardXP: (amount, description) => {
        if (!Number.isFinite(amount) || amount <= 0) return;
        gamifiedToast.xp(amount, description);
        invalidarProgresso();
      },
      rewardCoins: (amount, description) => {
        if (!Number.isFinite(amount) || amount <= 0) return;
        gamifiedToast.coins(amount, description);
      },
      unlockAchievement: (title, description) => {
        gamifiedToast.achievement(title, description);
        invalidarProgresso();
      },
      completeQuest: (title, description) => {
        gamifiedToast.quest(title, description);
      },
      updateStreak: (days) => {
        if (!Number.isFinite(days) || days <= 0) return;
        gamifiedToast.streak(days);
        invalidarProgresso();
      },
    }),
    [invalidarProgresso]
  );

  return (
    <GamificationContext.Provider value={valor}>{children}</GamificationContext.Provider>
  );
}
