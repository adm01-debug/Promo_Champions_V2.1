import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_TIMES } from '@/constants';

/**
 * Probabilidade (fração 0-1) de uma etapa pela fonte única do banco,
 * public.get_stage_probability (lê stage_probabilities). Devolve null quando a
 * etapa não tem probabilidade cadastrada.
 */
export function useStageProbabilityRpc(stage: string | null) {
  return useQuery({
    queryKey: ['stage-probability-rpc', stage],
    enabled: !!stage,
    staleTime: CACHE_TIMES.STALE_TIME,
    queryFn: async (): Promise<number | null> => {
      const { data, error } = await supabase.rpc('get_stage_probability', {
        p_stage: stage as string,
      });
      if (error) throw error;
      return data === null || data === undefined ? null : Number(data);
    },
  });
}
