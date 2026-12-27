import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Etapa em que todos os itens do pedido já chegaram (`orders.etapa`). */
export const ETAPAS_DO_PEDIDO: Record<string, string> = {
  arte_fechada: 'Arte fechada',
  compra_emitida: 'Compra emitida',
  material_aprovado: 'Material aprovado',
  gravado: 'Gravado',
  manuseado: 'Manuseado',
  pronto_para_faturar: 'Pronto para faturar',
  faturado: 'Nota emitida',
  despachado: 'Despachado',
  entregue: 'Entregue',
};

interface LinhaDeFato {
  evento_id: string;
  order_item_id: string | null;
  titulo: string;
  detalhe: string | null;
  quantidade: number | null;
  ocorrido_em: string;
}

export interface FatoDoPedido {
  id: string;
  titulo: string;
  detalhe: string | null;
  quando: string;
  itens: { id: string; quantidade: number | null }[];
}

/** Um aviso que cita vários itens vem em várias linhas: na tela é um fato só. */
export function agruparFatos(linhas: readonly LinhaDeFato[]): FatoDoPedido[] {
  const fatos = new Map<string, FatoDoPedido>();
  for (const l of linhas) {
    const fato = fatos.get(l.evento_id) ?? {
      id: l.evento_id,
      titulo: l.titulo,
      detalhe: l.detalhe,
      quando: l.ocorrido_em,
      itens: [],
    };
    if (l.order_item_id) {
      fato.itens.push({ id: l.order_item_id, quantidade: l.quantidade });
    }
    fatos.set(l.evento_id, fato);
  }
  return [...fatos.values()];
}

/** O que Compras, Estoque, Arte, Gravação, Financeiro e Logística avisaram do pedido. */
export function usePedidoFatos(pedidoId: string) {
  return useQuery({
    queryKey: ['pedido-fatos', pedidoId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pedido_fato')
        .select('evento_id, order_item_id, titulo, detalhe, quantidade, ocorrido_em')
        .eq('order_id', pedidoId)
        .order('ocorrido_em', { ascending: false })
        .limit(500);
      if (error) throw error;
      return agruparFatos(data ?? []);
    },
  });
}
