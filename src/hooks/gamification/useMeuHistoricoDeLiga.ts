import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { LinhaDoHistoricoDeLiga } from './leagueHistoryHelpers';

/** Histórico de liga do próprio vendedor (a RLS de league_history só devolve a linha dele). */
export function useMeuHistoricoDeLiga(limite = 26) {
  return useQuery({
    queryKey: ['league-history-me', limite],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<LinhaDoHistoricoDeLiga[]> => {
      const { data, error } = await supabase
        .from('league_history')
        .select(
          'id, league_id, rank_achieved, xp_earned, season_date, promoted, demoted, leagues(name, tier, icon)'
        )
        .order('season_date', { ascending: false })
        .limit(limite);
      if (error) throw error;
      // eslint-disable-next-line no-restricted-syntax -- embed tipado pelo select em string
      return (data ?? []) as unknown as LinhaDoHistoricoDeLiga[];
    },
  });
}
