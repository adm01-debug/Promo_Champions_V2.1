import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  rivalidadePorVendedor,
  type ParDeRivalidade,
  type RivalidadeDoVendedor,
} from './rivalidades';

/**
 * Rivalidades da temporada, indexadas por vendedor.
 *
 * public.race_rivalries_view existe desde 2026-04-18 e nenhuma tela a
 * consultava; o badge que a mostra (RivalryBadge) também estava escrito e
 * nunca renderizado. `rival_a`/`rival_b` são salesperson_id, os mesmos ids do
 * ranking, então o nome sai das linhas que a sidebar já tem — sem segunda
 * consulta.
 */
export function useRaceRivalries(seasonId?: string) {
  return useQuery<Map<string, RivalidadeDoVendedor>>({
    queryKey: ['race-rivalries', seasonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('race_rivalries_view')
        .select('rival_a, rival_b, swap_count, last_swap_at')
        .eq('season_id', seasonId!)
        .order('swap_count', { ascending: false })
        .limit(200);

      if (error) throw error;
      return rivalidadePorVendedor((data ?? []) as ParDeRivalidade[]);
    },
    enabled: !!seasonId,
    staleTime: 30_000,
  });
}
