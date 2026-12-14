import { createContext, useContext } from 'react';
import { gamifiedToast } from '@/components/ui/gamified-toast';

export interface GamificationContextType {
  celebrateLevelUp: (
    previousLevel: number,
    newLevel: number,
    rewards?: {
      xp?: number;
      coins?: number;
      title?: string;
      badge?: string;
    }
  ) => void;
  toast: typeof gamifiedToast;
  rewardXP: (amount: number, description?: string) => void;
  rewardCoins: (amount: number, description?: string) => void;
  unlockAchievement: (title: string, description?: string) => void;
  completeQuest: (title: string, description?: string) => void;
  updateStreak: (days: number) => void;
}

export const GamificationContext = createContext<GamificationContextType | null>(null);

/**
 * Retorna `null` quando nenhum provedor esta montado.
 *
 * Etapa 116 (A-92): o valor padrao silencioso escondeu por meses que o XP de
 * cadencia nunca era avisado -- o unico consumidor chamava `rewardXP` em um
 * contexto que sempre foi nulo. Em desenvolvimento o uso passa a **falhar**,
 * para o proximo consumidor sem provedor aparecer no teste em vez de virar
 * mais uma promessa muda na tela. O XP em si e creditado no servidor
 * (`trg_award_xp_on_quote_cadence_task_complete`); este contexto existe para
 * animacoes e level-up, e ainda nao tem provedor montado.
 */
export function useGamificationSafe() {
  const ctx = useContext(GamificationContext);
  if (!ctx && import.meta.env.DEV) {
    throw new Error(
      'useGamificationSafe sem provedor: monte <GamificationProvider> ou use toast direto'
    );
  }
  return ctx;
}
