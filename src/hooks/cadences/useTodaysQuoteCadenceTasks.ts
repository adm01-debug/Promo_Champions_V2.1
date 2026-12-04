import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { getLocalISODate } from '@/utils/dateHelpers';

interface TodaysQuoteCadenceTask {
  id: string;
  prospect_cadence_id: string;
  scheduled_date: string;
  status: string;
  prospect_cadence: {
    quote_id: string | null;
    salesperson_id: string;
    quote: { client_name: string; quote_number: string | null } | null;
  } | null;
}

/**
 * Returns pending cadence tasks scheduled for today that belong to quote cadences
 * (prospect_cadences.quote_id IS NOT NULL) for the current authenticated salesperson.
 */
export function useTodaysQuoteCadenceTasks() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useQuery({
    queryKey: ['todays-cadence-tasks', userId],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user?.id;
      if (!userId) return { count: 0, tasks: [] as TodaysQuoteCadenceTask[] };

      // Resolve salesperson id for current user
      const { data: sp } = await supabase
        .from('salespeople')
        .select('id')
        .eq('auth_user_id', userId)
        .maybeSingle();
      const salespersonId = sp?.id;
      if (!salespersonId) return { count: 0, tasks: [] as TodaysQuoteCadenceTask[] };

      const today = getLocalISODate();

      const { data, error } = await supabase
        .from('cadence_tasks')
        .select(
          `
          id, prospect_cadence_id, scheduled_date, status,
          prospect_cadence:prospect_cadences!inner(
            quote_id, salesperson_id,
            quote:quotes(client_name, quote_number)
          )
        `
        )
        .eq('scheduled_date', today)
        .eq('status', 'pending')
        .eq('prospect_cadence.salesperson_id', salespersonId)
        // Sem este filtro o badge do topo conta tarefa de cadência pausada,
        // cancelada ou concluída. O embed já é !inner, então o filtro remove a
        // linha de cadence_tasks em vez de só zerar prospect_cadence.
        .eq('prospect_cadence.status', 'active')
        .not('prospect_cadence.quote_id', 'is', null);

      if (error) throw error;

      // eslint-disable-next-line no-restricted-syntax
      const tasks = (data ?? []) as unknown as TodaysQuoteCadenceTask[];
      return { count: tasks.length, tasks };
    },
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}
