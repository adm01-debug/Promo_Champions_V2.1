import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { textoDaRecusa } from '@/hooks/orders/useAlteracaoPedido';

/** Um pedido de cancelamento, com o que a pessoa logada pode fazer nele. */
export interface CancelamentoPedido {
  id: string;
  order_id: string;
  numero: string;
  motivo: string;
  mensagem_cliente: string;
  solicitado_por: string | null;
  solicitado_em: string;
  material_comprado: 'sim' | 'nao' | 'nao_confirmado';
  /** Cancelado na hora por quem pediu: ainda não estava confirmado nem pago. */
  direto: boolean;
  status: 'aguardando_decisao' | 'aprovado' | 'recusado' | 'desistido';
  decidido_por: string | null;
  decidido_em: string | null;
  observacao: string | null;
  destino_do_sinal: 'devolver' | 'credito_cliente' | null;
  posso_decidir: boolean;
  posso_desistir: boolean;
}

/** O que acontece se a pessoa pedir o cancelamento agora. Quem responde é o banco. */
export type CaminhoDoCancelamento = 'direto' | 'gestao' | 'direcao' | 'nao_cancela';

export interface PessoaDaDirecao {
  email: string;
  nome: string | null;
  tem_conta: boolean;
}

const CHAVE = ['cancelamento-pedido'] as const;

export const cancelamentoAberto = (c: CancelamentoPedido) =>
  c.status === 'aguardando_decisao';

/** Os cancelamentos de um pedido, ou os abertos que a pessoa pode ver. */
export function useCancelamentos(orderId?: string) {
  return useQuery({
    queryKey: [...CHAVE, 'lista', orderId ?? 'abertos'],
    queryFn: async (): Promise<CancelamentoPedido[]> => {
      const { data, error } = await supabase.rpc(
        'pedido_cancelamento_listar',
        orderId ? { p_order_id: orderId } : {}
      );
      if (error) throw error;
      return data as object[] as CancelamentoPedido[];
    },
  });
}

export function useCaminhoDoCancelamento(orderId: string) {
  return useQuery({
    queryKey: [...CHAVE, 'caminho', orderId],
    queryFn: async (): Promise<CaminhoDoCancelamento> => {
      const { data, error } = await supabase.rpc('pedido_cancelamento_previa', {
        p_order_id: orderId,
      });
      if (error) throw error;
      return data as CaminhoDoCancelamento;
    },
  });
}

export function useDirecao(habilitado: boolean) {
  return useQuery({
    queryKey: [...CHAVE, 'direcao'],
    enabled: habilitado,
    queryFn: async (): Promise<PessoaDaDirecao[]> => {
      const { data, error } = await supabase.rpc('pedido_direcao_listar');
      if (error) throw error;
      return data;
    },
  });
}

function useAcao<T>(
  acao: (v: T) => PromiseLike<{ data: unknown; error: unknown }>,
  sucesso: (resposta: unknown) => string
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: T) => {
      const { data, error } = await acao(v);
      if (error) throw error;
      return data;
    },
    onSuccess: resposta => {
      toast.success(sucesso(resposta));
    },
    onError: e => {
      toast.error(textoDaRecusa(e));
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: CHAVE });
      void qc.invalidateQueries({ queryKey: ['order'] });
    },
  });
}

export const usePedirCancelamento = () =>
  useAcao(
    (v: { orderId: string; motivo: string; mensagem: string }) =>
      supabase.rpc('pedido_cancelamento_solicitar', {
        p_order_id: v.orderId,
        p_motivo: v.motivo,
        p_mensagem_cliente: v.mensagem,
      }),
    resposta =>
      resposta === 'cancelado'
        ? 'Pedido cancelado. Os outros setores foram avisados.'
        : 'Cancelamento enviado para decisão. O pedido continua valendo até lá.'
  );

export const useDecidirCancelamento = () =>
  useAcao(
    (v: { id: string; aprovar: boolean; observacao: string }) =>
      supabase.rpc('pedido_cancelamento_decidir', {
        p_id: v.id,
        p_aprovar: v.aprovar,
        ...(v.observacao.trim() ? { p_observacao: v.observacao } : {}),
      }),
    resposta =>
      resposta === 'passou_para_a_direcao'
        ? 'A resposta de Compras mudou nesse meio-tempo. Nada foi cancelado: agora quem decide é a direção.'
        : resposta === 'aprovado'
          ? 'Pedido cancelado. Os outros setores foram avisados.'
          : 'Cancelamento recusado. O pedido continua.'
  );

export const useDesistirCancelamento = () =>
  useAcao(
    (v: { id: string }) => supabase.rpc('pedido_cancelamento_desistir', { p_id: v.id }),
    () => 'Cancelamento retirado. O pedido continua.'
  );

export const useDefinirDirecao = () =>
  useAcao(
    (v: { email: string; ativo: boolean }) =>
      supabase.rpc('pedido_direcao_definir', { p_email: v.email, p_ativo: v.ativo }),
    () => 'Direção atualizada'
  );
