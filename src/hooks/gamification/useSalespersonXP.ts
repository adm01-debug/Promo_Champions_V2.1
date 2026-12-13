import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  LEVEL_INFO,
  LEVEL_THRESHOLDS,
  XP_REWARDS,
  calculateLevelFromXP,
  getLevelInfo,
  applyXpConfig,
  type AppConfigRow,
  type XPConfigKey,
} from '@/lib/xpLevels';

export { LEVEL_INFO, LEVEL_THRESHOLDS, XP_REWARDS, calculateLevelFromXP, getLevelInfo };

interface SalespersonXP {
  id: string;
  salesperson_id: string;
  total_xp: number;
  current_level: number;
  xp_to_next_level: number;
  created_at: string;
  updated_at: string;
}

// ── Config dinâmica (public.app_config) ─────────────────────────────────────
// Chaves e aplicadores vivem em `src/lib/xpLevels.ts`; aqui só a busca.
const XP_CONFIG_KEYS: XPConfigKey[] = [
  'xp.level_thresholds',
  'xp.level_info',
  'xp.rewards',
];

function useXpConfig() {
  return useQuery({
    queryKey: ['app-config', 'xp'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_config' as never)
        .select('key, value')
        .in('key', [...XP_CONFIG_KEYS]);
      if (error) throw error;
      applyXpConfig((data ?? []) as AppConfigRow[]);
      return data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });
}

export function useSalespersonXP(salespersonId?: string) {
  useXpConfig();
  return useQuery({
    queryKey: ['salesperson-xp', salespersonId],
    queryFn: async () => {
      if (!salespersonId) return null;

      const { data, error } = await supabase
        .from('salesperson_xp')
        .select('*')
        .eq('salesperson_id', salespersonId)
        .maybeSingle();

      if (error) throw error;
      return data as SalespersonXP | null;
    },
    enabled: !!salespersonId,
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useAllSalespeopleXP() {
  return useQuery({
    queryKey: ['all-salespeople-xp'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('salesperson_xp')
        .select(
          `
          *,
          salespeople:salesperson_id (id, name, avatar_url, role)
        `
        )
        .order('total_xp', { ascending: false });

      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });
}

/** Uma linha do extrato de XP, como gravada em public.xp_history. */
export interface XPHistory {
  id: string;
  salesperson_id: string;
  xp_amount: number;
  source_type: string;
  source_id: string | null;
  description: string | null;
  created_at: string;
}

/**
 * Extrato de XP do vendedor: de onde veio cada ganho, do mais recente para o
 * mais antigo. A tabela xp_history ja era GRAVADA pelos fluxos de desafio,
 * missao e sequencia (useDailyChallenges, useDailyMissions,
 * useWeeklyChallenges) e nunca era LIDA por ninguem -- o saldo aparecia sem
 * extrato, e pontuacao contestada por vendedor nao tinha como ser conferida.
 *
 * A RLS de xp_history ja permite a leitura certa:
 *   (salesperson_id = get_current_salesperson_id()) OR is_admin_or_manager(auth.uid())
 * ou seja, o vendedor ve o proprio extrato e admin/gestor ve o de todos.
 */
export function useXPHistory(salespersonId?: string) {
  return useQuery({
    queryKey: ['xp-history', salespersonId],
    queryFn: async () => {
      if (!salespersonId) return [];

      const { data, error } = await supabase
        .from('xp_history')
        .select('*')
        .eq('salesperson_id', salespersonId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return (data || []) as XPHistory[];
    },
    enabled: !!salespersonId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}
