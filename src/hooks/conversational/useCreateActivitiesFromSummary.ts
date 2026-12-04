import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export function useCreateActivitiesFromSummary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (recording_id: string) => {
      const { data, error } = await supabase.rpc('create_activities_from_action_items', {
        _recording_id: recording_id,
      });
      if (error) throw error;
      return data as number;
    },
    onSuccess: count => {
      // A RPC grava em public.tasks (migration 20261202180000): sem invalidar
      // ['tasks'] a lista de tarefas (useTaskQueries usa ['tasks', userId])
      // continuaria mostrando o estado antigo e o vendedor acharia que nada
      // foi criado. ['activities'] fica por causa da checagem de legado.
      qc.invalidateQueries({ queryKey: ['tasks'] });
      qc.invalidateQueries({ queryKey: ['activities'] });
      toast.success(
        count > 0
          ? `${count} tarefa(s) de follow-up criada(s) ✅`
          : 'Nenhuma nova tarefa (já existem para esta call)'
      );
    },
    onError: e => toast.error(`Erro: ${e instanceof Error ? e.message : 'desconhecido'}`),
  });
}
