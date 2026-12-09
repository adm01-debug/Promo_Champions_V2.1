import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export interface ScoreDoCliente {
  id: string;
  lead_score: number | null;
}

/**
 * Cliente (id + lead_score) pelo nome. clients.lead_score é criada pela
 * migration 20261216030000 e ainda não consta em types.ts, daí o cast.
 */
export function useClientLeadScore(clientName: string | undefined) {
  return useQuery({
    queryKey: ['client-lead-score', clientName],
    enabled: !!clientName,
    queryFn: async (): Promise<ScoreDoCliente | null> => {
      const { data, error } = await supabase
        .from('clients')
        .select('id, lead_score' as never)
        .eq('name', clientName as string)
        .is('deleted_at', null)
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as never as ScoreDoCliente | null) ?? null;
    },
  });
}

/** Recalcula o score pelo RPC update_lead_score e recarrega o valor gravado. */
export function useRecalculateLeadScore(clientName: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (clientId: string) => {
      const { error } = await supabase.rpc('update_lead_score', { client_id: clientId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Score do lead recalculado');
      qc.invalidateQueries({ queryKey: ['client-lead-score', clientName] });
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível recalcular o score: ${e.message}`),
  });
}
