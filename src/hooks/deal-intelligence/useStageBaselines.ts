import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_TIMES } from '@/constants';
import { toast } from 'sonner';

export interface StageBaseline {
  id: string;
  stage: string;
  owner_id: string | null;
  avg_days: number;
  median_days: number;
  p75_days: number;
  sample_size: number;
  calculated_at: string;
}

export const useStageBaselines = (ownerId?: string | null) => {
  return useQuery({
    queryKey: ['stage-baselines', ownerId ?? 'global'],
    queryFn: async () => {
      let q = supabase
        .from('stage_velocity_baselines')
        .select('*')
        .order('avg_days', { ascending: false });
      q = ownerId ? q.eq('owner_id', ownerId) : q.is('owner_id', null);
      const { data, error } = await q;
      if (error) throw error;
      // eslint-disable-next-line no-restricted-syntax
      return (data || []) as unknown as StageBaseline[];
    },
    staleTime: CACHE_TIMES.STALE_TIME,
  });
};

interface RespostaRecalculo {
  data?: { baselines?: number; estagios?: number };
}

export const useRefreshStageBaselines = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      // Função canônica: recompute-stage-baselines (refresh-stage-baselines foi
      // removida — seu upsert falhava silenciosamente por falta de constraint).
      const { data, error } = await supabase.functions.invoke<RespostaRecalculo>(
        'recompute-stage-baselines',
        {
          body: {},
        }
      );
      if (error) throw error;
      return data;
    },
    // A função pode terminar bem e não calcular nada (sem transição de estágio
    // concluída no histórico). Dizer "atualizadas" nesse caso escondia a tela
    // vazia — o número vem na resposta, então mostre o número.
    onSuccess: resposta => {
      const total = resposta?.data?.baselines ?? 0;
      if (total === 0) {
        toast.warning(
          'Nenhuma baseline calculada: sem transição de estágio concluída no histórico'
        );
      } else {
        toast.success(`${total} baselines de velocidade atualizadas`);
      }
      qc.invalidateQueries({ queryKey: ['stage-baselines'] });
    },
    onError: () => toast.error('Erro ao atualizar baselines'),
  });
};
