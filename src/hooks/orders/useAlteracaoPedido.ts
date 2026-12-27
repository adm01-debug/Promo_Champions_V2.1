import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

/**
 * Alteração de pedido formalizado (decisão do dono, 15/12/2026): quatro áreas
 * aprovam, o cliente aprova de novo por e-mail e só então o pedido muda.
 * Toda a regra está nas funções `alteracao_pedido_*`; aqui só se chama e se mostra.
 */
export const AREAS = ['comercial', 'compras', 'financeiro', 'arte_final'] as const;
export type AreaAprovadora = (typeof AREAS)[number];

export const ROTULO_AREA: Record<AreaAprovadora, string> = {
  comercial: 'Coordenador Comercial',
  compras: 'Coordenador de Compras',
  financeiro: 'Diretora Financeira',
  arte_final: 'Arte-final (fechamento)',
};

export type StatusAlteracao =
  'em_aprovacao' | 'aguardando_cliente' | 'aplicada' | 'recusada' | 'cancelada';

export const STATUS_ALTERACAO: Record<
  StatusAlteracao,
  { rotulo: string; tom: 'secondary' | 'default' | 'destructive' | 'outline' }
> = {
  em_aprovacao: { rotulo: 'Em aprovação interna', tom: 'secondary' },
  aguardando_cliente: { rotulo: 'Falta o cliente aprovar', tom: 'secondary' },
  aplicada: { rotulo: 'Em vigor', tom: 'default' },
  recusada: { rotulo: 'Recusada', tom: 'destructive' },
  cancelada: { rotulo: 'Cancelada', tom: 'outline' },
};

export interface ItemAlterado {
  item_id: string;
  produto: string;
  de: { quantidade: number; preco: number };
  para: { quantidade: number; preco: number };
}

export interface DecisaoDaArea {
  area: AreaAprovadora;
  aprovou: boolean;
  observacao: string | null;
  decidido_em: string;
}

export interface AlteracaoPedido {
  id: string;
  order_id: string;
  quote_id: string;
  numero: string;
  cliente: string | null;
  vendedor: string | null;
  itens: ItemAlterado[];
  prazo_anterior: string | null;
  prazo_novo: string | null;
  outras_mudancas: string | null;
  valor_anterior: number;
  valor_novo: number;
  motivo: string;
  status: StatusAlteracao;
  solicitado_em: string;
  aprovada_em: string | null;
  /** Até quando as quatro áreas decidem (horas úteis do parâmetro). */
  prazo_em: string | null;
  atrasada: boolean;
  posso_confirmar: boolean;
  posso_cancelar: boolean;
  areas_para_decidir: AreaAprovadora[];
  decisoes: DecisaoDaArea[];
}

const CHAVE = ['alteracao-pedido'] as const;

/** As recusas do banco vêm como "[CODIGO] texto": o texto é para o usuário. */
export function textoDaRecusa(e: unknown): string {
  const msg = (e as { message?: string } | null)?.message ?? '';
  if (msg.includes('not_authorized')) return 'Você não tem permissão para isso.';
  return (
    /^\[[A-Z_]+\]\s*(.+)$/s.exec(msg)?.[1] ??
    'Não foi possível concluir. Atualize a página e tente de novo.'
  );
}

/** Alterações de um pedido, ou todas as que a pessoa pode ver. */
export function useAlteracoesPedido(orderId?: string) {
  return useQuery({
    queryKey: [...CHAVE, 'lista', orderId ?? 'todas'],
    queryFn: async (): Promise<AlteracaoPedido[]> => {
      const { data, error } = await supabase.rpc(
        'alteracao_pedido_listar',
        orderId ? { p_order_id: orderId } : {}
      );
      if (error) throw error;
      return (data ?? []) as object[] as AlteracaoPedido[];
    },
  });
}

/** `user_id` vazio: pessoa prevista, que ainda não tem conta. */
export interface AprovadorDeAlteracao {
  area: string;
  user_id: string | null;
  email: string;
  nome: string | null;
}

export function useAprovadoresDeAlteracao(habilitado: boolean) {
  return useQuery({
    queryKey: [...CHAVE, 'aprovadores'],
    enabled: habilitado,
    queryFn: async (): Promise<AprovadorDeAlteracao[]> => {
      const { data, error } = await supabase.rpc('alteracao_pedido_aprovadores');
      if (error) throw error;
      return data ?? [];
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
      toast.error(textoDaRecusa(e));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: CHAVE });
      qc.invalidateQueries({ queryKey: ['order'] });
    },
  });
}

export interface NovaAlteracao {
  orderId: string;
  itens: { item_id: string; quantidade: number; preco: number }[];
  motivo: string;
  prazoNovo: string | null;
  outrasMudancas: string | null;
}

export const useSolicitarAlteracao = () =>
  useAcao(
    (v: NovaAlteracao) =>
      supabase.rpc('alteracao_pedido_solicitar', {
        p_order_id: v.orderId,
        p_itens: v.itens,
        p_motivo: v.motivo,
        ...(v.prazoNovo ? { p_prazo_novo: v.prazoNovo } : {}),
        ...(v.outrasMudancas ? { p_outras_mudancas: v.outrasMudancas } : {}),
      }),
    'Alteração enviada para as quatro aprovações'
  );

export const useDecidirAlteracao = () =>
  useAcao(
    (v: { id: string; area: AreaAprovadora; aprovar: boolean; observacao: string }) =>
      supabase.rpc('alteracao_pedido_decidir', {
        p_id: v.id,
        p_area: v.area,
        p_aprovar: v.aprovar,
        p_observacao: v.observacao,
      }),
    'Decisão registrada'
  );

export const useConfirmarClienteNaAlteracao = () =>
  useAcao(
    (v: { id: string; provaId: string }) =>
      supabase.rpc('alteracao_pedido_confirmar_cliente', {
        p_id: v.id,
        p_prova_id: v.provaId,
      }),
    'Cliente aprovou: o pedido foi alterado'
  );

export const useCancelarAlteracao = () =>
  useAcao(
    (v: { id: string }) => supabase.rpc('alteracao_pedido_cancelar', { p_id: v.id }),
    'Alteração cancelada'
  );

export const useDefinirAprovador = () =>
  useAcao(
    (v: { area: AreaAprovadora; email: string; ativo: boolean }) =>
      supabase.rpc('alteracao_pedido_aprovador_definir', {
        p_area: v.area,
        p_email: v.email,
        p_ativo: v.ativo,
      }),
    'Aprovadores atualizados'
  );
