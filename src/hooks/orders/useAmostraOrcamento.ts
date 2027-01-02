import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { mensagemDaRecusa } from '@/hooks/orders/useEnvioParcial';

/**
 * E463 - amostra por foto e amostra enviada no orcamento. O vendedor registra,
 * o Diretor aprova (quem registrou nao aprova a propria), o vendedor avanca o
 * envio e conclui. Tudo e conferido no banco; aqui so se chama e se mostra.
 * Cobranca da amostra: pendente da regra escrita do dono (Q037).
 */
export type TipoAmostra = 'foto' | 'enviada';
export type StatusAmostra =
  'aguardando_aprovacao' | 'aprovada' | 'recusada' | 'enviada' | 'concluida';
export type CobrancaAmostra = 'pendente_regra' | 'cobrada' | 'isenta';

export interface ItemAmostra {
  item_id: string;
  quantidade: number;
}

export interface AmostraOrcamento {
  id: string;
  order_id: string;
  tipo: TipoAmostra;
  itens: ItemAmostra[];
  enderecos: number;
  motivo: string;
  status: StatusAmostra;
  solicitado_por: string | null;
  solicitado_em: string;
  aprovado_por: string | null;
  aprovado_em: string | null;
  recusado_por: string | null;
  recusado_em: string | null;
  motivo_recusa: string | null;
  aviso_limite: string | null;
  cobranca_status: CobrancaAmostra;
  cobranca_id: string | null;
  observacao: string | null;
}

export const TIPO_AMOSTRA: Record<TipoAmostra, string> = {
  foto: 'Amostra por foto',
  enviada: 'Amostra enviada',
};

export const STATUS_AMOSTRA: Record<
  StatusAmostra,
  { rotulo: string; tom: 'secondary' | 'default' | 'destructive' | 'outline' }
> = {
  aguardando_aprovacao: { rotulo: 'Aguardando aprovacao do Diretor', tom: 'secondary' },
  aprovada: { rotulo: 'Aprovada', tom: 'default' },
  recusada: { rotulo: 'Recusada', tom: 'destructive' },
  enviada: { rotulo: 'Enviada', tom: 'default' },
  concluida: { rotulo: 'Concluida', tom: 'outline' },
};

const CHAVE = ['amostra-orcamento'] as const;

const CAMPOS =
  'id, order_id, tipo, itens, enderecos, motivo, status, solicitado_por, solicitado_em, aprovado_por, aprovado_em, recusado_por, recusado_em, motivo_recusa, aviso_limite, cobranca_status, cobranca_id, observacao';

export function useAmostrasDoPedido(orderId: string) {
  return useQuery({
    queryKey: [...CHAVE, 'pedido', orderId],
    queryFn: async (): Promise<AmostraOrcamento[]> => {
      const { data, error } = await supabase
        .from('orcamento_amostra')
        .select(CAMPOS)
        .eq('order_id', orderId)
        .order('solicitado_em', { ascending: false });
      if (error) throw error;
      return (data ?? []) as object[] as AmostraOrcamento[];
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
      toast.error(mensagemDaRecusa(e, 'Nao foi possivel concluir. Tente de novo.'));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: CHAVE }),
  });
}

export const useRegistrarAmostra = () =>
  useAcao(
    (v: {
      orderId: string;
      tipo: TipoAmostra;
      itens: ItemAmostra[];
      motivo: string;
      enderecos: number;
    }) =>
      supabase.rpc('orcamento_amostra_registrar', {
        p_order_id: v.orderId,
        p_tipo: v.tipo,
        p_itens: v.itens as never,
        p_motivo: v.motivo,
        p_enderecos: v.enderecos,
      }),
    'Amostra registrada. Aguardando aprovacao do Diretor.'
  );

export const useDecidirAmostra = () =>
  useAcao(
    (v: { id: string; aprovar: boolean; motivoRecusa?: string }) =>
      supabase.rpc('orcamento_amostra_decidir', {
        p_id: v.id,
        p_aprovar: v.aprovar,
        p_motivo_recusa: v.aprovar ? undefined : v.motivoRecusa,
      }),
    'Decisao registrada'
  );

export const useIniciarEnvioAmostra = () =>
  useAcao(
    (v: { id: string }) =>
      supabase.rpc('orcamento_amostra_iniciar_envio', { p_id: v.id }),
    'Amostra marcada como enviada'
  );

export const useConcluirAmostra = () =>
  useAcao(
    (v: { id: string }) => supabase.rpc('orcamento_amostra_concluir', { p_id: v.id }),
    'Amostra concluida'
  );
