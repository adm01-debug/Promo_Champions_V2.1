import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { ApostaDeDesempenho } from './apostasHelpers';

const KEY = ['admin-performance-bets'] as const;

/** Todas as apostas (RLS libera admin/gestor), mais recentes primeiro. */
export function useAdminApostas() {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<ApostaDeDesempenho[]> => {
      const { data, error } = await supabase
        .from('performance_bets')
        .select(
          'id, salesperson_id, bet_type, target_value, current_value, xp_wagered, xp_multiplier, status, description, ends_at, resolved_at, salespeople(name)'
        )
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      // eslint-disable-next-line no-restricted-syntax -- embed tipado pelo select em string
      return (data ?? []) as unknown as ApostaDeDesempenho[];
    },
    staleTime: 30_000,
  });
}

export interface ResultadoDaLiquidacao {
  won: number;
  lost: number;
}

/** Liquida apostas ganhas/vencidas via public.admin_settle_performance_bets() (só admin). */
export function useLiquidarApostas() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<ResultadoDaLiquidacao> => {
      const { data, error } = await supabase.rpc(
        'admin_settle_performance_bets' as never
      );
      if (error) throw error;
      const r = (data ?? {}) as Partial<ResultadoDaLiquidacao>;
      return { won: Number(r.won ?? 0), lost: Number(r.lost ?? 0) };
    },
    onSuccess: r => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: ['gamified-profile'] });
      toast.success(
        r.won + r.lost === 0
          ? 'Nenhuma aposta pendente de liquidação'
          : `Liquidadas: ${r.won} ganhas e ${r.lost} perdidas`
      );
    },
    onError: e =>
      toast.error(e instanceof Error ? e.message : 'Erro ao liquidar as apostas'),
  });
}
