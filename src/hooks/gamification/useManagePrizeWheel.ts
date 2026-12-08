import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { PremioPayload } from '@/components/competitive/premioForm';

export interface PrizeCatalogItem {
  id: string;
  label: string;
  prize_type: string;
  prize_value: number;
  color: string;
  probability: number;
  is_active: boolean;
  sort_order: number;
}

/** Todos os prêmios cadastrados (ativos e inativos), na ordem da roda. Só o admin chega aqui. */
export function usePrizeWheelCatalog(enabled = true) {
  return useQuery({
    queryKey: ['prize-wheel-catalog'],
    enabled,
    queryFn: async (): Promise<PrizeCatalogItem[]> => {
      const { data, error } = await supabase
        .from('prize_wheel_prizes')
        .select(
          'id, label, prize_type, prize_value, color, probability, is_active, sort_order'
        )
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true })
        .order('id', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });
}

function useInvalidarPremios() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['prize-wheel-prizes'] });
    queryClient.invalidateQueries({ queryKey: ['prize-wheel-catalog'] });
  };
}

export function useCreatePrize() {
  const invalidar = useInvalidarPremios();
  return useMutation({
    mutationFn: async ({
      payload,
      sortOrder,
    }: {
      payload: PremioPayload;
      sortOrder: number;
    }) => {
      const { error } = await supabase
        .from('prize_wheel_prizes')
        .insert({ ...payload, sort_order: sortOrder });
      if (error) throw error;
    },
    onSuccess: invalidar,
  });
}

export function useUpdatePrize() {
  const invalidar = useInvalidarPremios();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: PremioPayload }) => {
      // A RLS recusa em silêncio (0 linhas, sem erro): confere o retorno.
      const { data, error } = await supabase
        .from('prize_wheel_prizes')
        .update(payload)
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data?.length) {
        throw Object.assign(new Error('Sem permissão para editar este prêmio.'), {
          code: '42501',
        });
      }
    },
    onSuccess: invalidar,
  });
}

export function useDeletePrize() {
  const invalidar = useInvalidarPremios();
  return useMutation({
    mutationFn: async (id: string) => {
      // O histórico de giros guarda o rótulo em texto: apagar o prêmio não o altera.
      const { data, error } = await supabase
        .from('prize_wheel_prizes')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if (!data?.length) {
        throw Object.assign(new Error('Sem permissão para apagar este prêmio.'), {
          code: '42501',
        });
      }
    },
    onSuccess: invalidar,
  });
}
