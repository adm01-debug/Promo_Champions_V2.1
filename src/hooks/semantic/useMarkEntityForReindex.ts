import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export type EntidadeIndexavel =
  'client' | 'lead' | 'deal' | 'activity' | 'call_recording';

/**
 * Marca UMA entidade para reindexação: public.mark_entity_for_reindex apaga a
 * linha dela em semantic_index (somente admin/manager; o banco responde
 * 'forbidden' aos demais). Em seguida chama `semantic-index-entity` só para
 * essa entidade, para o resultado aparecer na busca sem esperar a próxima
 * rodada de `semantic-reindex-batch`.
 */
export function useMarkEntityForReindex() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      tipo,
      id,
    }: {
      tipo: EntidadeIndexavel;
      id: string;
    }): Promise<{ reindexada: boolean }> => {
      const { error } = await supabase.rpc('mark_entity_for_reindex', {
        _entity_type: tipo,
        _entity_id: id,
      });
      if (error) throw error;

      const { data, error: erroIndexacao } = await supabase.functions.invoke<{
        ok?: boolean;
        skipped?: boolean;
      }>('semantic-index-entity', { body: { entity_type: tipo, entity_id: id } });
      // A marcação já valeu: se a indexação falhar, o painel de cobertura reindexa depois.
      return { reindexada: !erroIndexacao && data?.ok === true };
    },
    onSuccess: ({ reindexada }) => {
      if (reindexada) toast.success('Busca atualizada para este registro');
      else
        toast.warning('Registro marcado para reindexação', {
          description:
            'A reindexação automática não respondeu; ele entra na próxima rodada.',
        });
      qc.invalidateQueries({ queryKey: ['semantic-coverage'] });
    },
    onError: (e: Error) =>
      toast.error(
        e.message.includes('forbidden')
          ? 'Apenas admin ou gestor pode reindexar a busca.'
          : `Não foi possível reindexar: ${e.message}`
      ),
  });
}
