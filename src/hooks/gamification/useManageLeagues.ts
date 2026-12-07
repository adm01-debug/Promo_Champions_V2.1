import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { LigaPayload } from '@/components/competitive/ligaForm';

/** Cor do ícone por nível; a coluna é NOT NULL e nenhuma tela a lê hoje. */
const COR_PADRAO = '#6366f1';

function useInvalidarLigas() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['league-catalog'] });
    queryClient.invalidateQueries({ queryKey: ['league-enrollment'] });
    queryClient.invalidateQueries({ queryKey: ['salesperson-leagues'] });
  };
}

export function useCreateLeague() {
  const invalidar = useInvalidarLigas();
  return useMutation({
    mutationFn: async (payload: LigaPayload) => {
      const { error } = await supabase
        .from('leagues')
        .insert({ ...payload, color: COR_PADRAO });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useUpdateLeague() {
  const invalidar = useInvalidarLigas();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: LigaPayload }) => {
      // A RLS recusa em silêncio (0 linhas, sem erro): confere o retorno.
      const { data, error } = await supabase
        .from('leagues')
        .update(payload)
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data?.length) {
        throw Object.assign(new Error('Sem permissão para editar esta liga.'), {
          code: '42501',
        });
      }
    },
    onSuccess: invalidar,
  });
}

export function useDeleteLeague() {
  const invalidar = useInvalidarLigas();
  return useMutation({
    mutationFn: async (id: string) => {
      // O banco só apaga liga vazia; liga com inscritos devolve 0 linhas, sem erro.
      const { data, error } = await supabase
        .from('leagues')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data?.length) {
        throw new Error(
          'Não foi possível apagar: a liga tem vendedores inscritos ou você não tem permissão.'
        );
      }
    },
    onSuccess: invalidar,
  });
}
