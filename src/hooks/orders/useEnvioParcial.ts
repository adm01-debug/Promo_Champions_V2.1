import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

/**
 * Envio parcial do pedido: o vendedor pede, o Coordenador Comercial autoriza
 * (decisão do dono, 15/12/2026). Quantidade, permissão e fase do pedido são
 * conferidas no banco; aqui só se chama a função e se mostra a resposta.
 */
export type StatusEnvioParcial = 'pendente' | 'autorizado' | 'recusado' | 'cancelado';

export interface ItemEnvioParcial {
  item_id: string;
  produto: string;
  quantidade: number;
}

export interface EnvioParcial {
  id: string;
  itens: ItemEnvioParcial[];
  motivo: string;
  status: StatusEnvioParcial;
  solicitado_por: string | null;
  solicitado_em: string;
  observacao: string | null;
}

export interface EnvioParcialNaFila extends Omit<EnvioParcial, 'solicitado_por'> {
  order_id: string;
  numero: string;
  cliente: string | null;
  vendedor: string | null;
  pedi_eu: boolean;
}

export const STATUS_ENVIO_PARCIAL: Record<
  StatusEnvioParcial,
  { rotulo: string; tom: 'secondary' | 'default' | 'destructive' | 'outline' }
> = {
  pendente: { rotulo: 'Aguardando autorização', tom: 'secondary' },
  autorizado: { rotulo: 'Autorizado', tom: 'default' },
  recusado: { rotulo: 'Recusado', tom: 'destructive' },
  cancelado: { rotulo: 'Cancelado', tom: 'outline' },
};

const CHAVE = ['envio-parcial'] as const;

/** As recusas do banco vêm como "[CODIGO] texto": o texto é para o usuário. */
export function mensagemDaRecusa(e: unknown, padrao: string): string {
  const msg = (e as { message?: string } | null)?.message ?? '';
  return /^\[[A-Z_]+\]\s*(.+)$/s.exec(msg)?.[1] ?? padrao;
}

/** Quanto de cada item ainda pode ser pedido: o do pedido menos o já autorizado. */
export function saldoPorItem(
  itens: readonly { id: string; quantity: number }[],
  envios: readonly Pick<EnvioParcial, 'status' | 'itens'>[]
): Record<string, number> {
  const saldo = Object.fromEntries(itens.map(i => [i.id, i.quantity]));
  for (const e of envios) {
    if (e.status !== 'autorizado') continue;
    for (const i of e.itens) {
      const atual = saldo[i.item_id];
      if (atual !== undefined) saldo[i.item_id] = atual - i.quantidade;
    }
  }
  return saldo;
}

export function useEnviosParciaisDoPedido(orderId: string) {
  return useQuery({
    queryKey: [...CHAVE, 'pedido', orderId],
    queryFn: async (): Promise<EnvioParcial[]> => {
      const { data, error } = await supabase
        .from('pedido_envio_parcial')
        .select('id, itens, motivo, status, solicitado_por, solicitado_em, observacao')
        .eq('order_id', orderId)
        .order('solicitado_em', { ascending: false });
      if (error) throw error;
      return (data ?? []) as object[] as EnvioParcial[];
    },
  });
}

export function useFilaEnvioParcial() {
  return useQuery({
    queryKey: [...CHAVE, 'fila'],
    queryFn: async (): Promise<EnvioParcialNaFila[]> => {
      const { data, error } = await supabase.rpc('pedido_envio_parcial_fila');
      if (error) throw error;
      return (data ?? []) as object[] as EnvioParcialNaFila[];
    },
  });
}

function useAcao<T>(acao: (v: T) => PromiseLike<{ error: unknown }>, sucesso: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: T) => {
      const { error } = await acao(v);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(sucesso);
    },
    onError: e => {
      toast.error(mensagemDaRecusa(e, 'Não foi possível concluir. Tente de novo.'));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: CHAVE }),
  });
}

export const useSolicitarEnvioParcial = () =>
  useAcao(
    (v: {
      orderId: string;
      itens: { item_id: string; quantidade: number }[];
      motivo: string;
      faturarParcial: boolean;
    }) =>
      supabase.rpc('pedido_envio_parcial_solicitar', {
        p_order_id: v.orderId,
        p_itens: v.itens,
        p_motivo: v.motivo,
        p_faturar_parcial: v.faturarParcial,
      }),
    'Pedido de envio parcial enviado ao Coordenador Comercial'
  );

export const useDecidirEnvioParcial = () =>
  useAcao(
    (v: { id: string; autorizar: boolean; observacao: string }) =>
      supabase.rpc('pedido_envio_parcial_decidir', {
        p_id: v.id,
        p_autorizar: v.autorizar,
        p_observacao: v.observacao,
      }),
    'Decisão registrada'
  );

export const useCancelarEnvioParcial = () =>
  useAcao(
    (v: { id: string }) => supabase.rpc('pedido_envio_parcial_cancelar', { p_id: v.id }),
    'Pedido de envio parcial cancelado'
  );
