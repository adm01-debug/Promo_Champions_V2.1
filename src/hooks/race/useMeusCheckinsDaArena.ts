import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Datas dos check-ins do próprio usuário na temporada (RLS: só os dele). */
export function useMeusCheckinsDaArena(seasonId: string | undefined) {
  return useQuery({
    queryKey: ['race-my-checkins', seasonId],
    enabled: !!seasonId,
    staleTime: 60_000,
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase
        .from('race_user_daily_checkins')
        .select('checkin_date')
        .eq('season_id', seasonId!)
        .order('checkin_date', { ascending: false })
        .limit(60);
      if (error) throw error;
      return (data ?? []).map(r => r.checkin_date);
    },
  });
}
