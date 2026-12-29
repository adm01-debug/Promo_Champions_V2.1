import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { textoDaRecusa } from '@/hooks/orders/useAlteracaoPedido';

export interface QuemGravaDoItem {
  item_id: string;
  quem: 'fornecedor' | 'interna' | 'misto' | 'nenhuma' | 'nao_informado';
  pode_definir: boolean;
}

const chave = (pedidoId: string) => ['order', 'quem-grava', pedidoId];

/** Quem grava cada item. Quem não pode saber recebe a lista vazia. */
export function useQuemGrava(pedidoId: string) {
  return useQuery({
    queryKey: chave(pedidoId),
    queryFn: async (): Promise<QuemGravaDoItem[]> => {
      const { data, error } = await supabase.rpc('pedido_quem_grava', {
        p_order_id: pedidoId,
      });
      if (error) throw error;
      return data as QuemGravaDoItem[];
    },
  });
}

export function useDefinirQuemGrava(pedidoId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { itemId: string; externa: boolean }) => {
      const { data, error } = await supabase.rpc('pedido_item_definir_gravacao', {
        p_item_id: v.itemId,
        p_externa: v.externa,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: resposta => {
      if (resposta === 'avisar_compras') {
        toast.warning(
          'Registrado. Compras já recebeu este item sem essa informação: avise a equipe antes da compra.'
        );
      } else {
        toast.success('Registrado. Compras recebe junto com o item.');
      }
    },
    onError: e => {
      toast.error(textoDaRecusa(e));
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: chave(pedidoId) }),
  });
}
