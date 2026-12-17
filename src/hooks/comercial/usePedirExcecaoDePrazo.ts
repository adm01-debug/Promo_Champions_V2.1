import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

/**
 * Pedido de exceção da política de prazo, feito a partir de um pedido.
 *
 * O banco já tinha a mesa posta e ninguém sentava nela: a policy
 * `comercial_excecao_insert` exige `solicitado_por = auth.uid()` com decisão
 * pendente, a fila em /politica-prazo decide, o trigger grava a trilha e
 * `prazo_pontualidade_painel` conta as exceções ao lado do atraso por
 * fornecedor. Faltava só a porta de entrada.
 */

export interface ExcecaoDePrazoDoPedido {
  id: string;
  motivo: string;
  decisao: 'pendente' | 'aprovada' | 'recusada';
  observacao: string | null;
  decidido_em: string | null;
  created_at: string;
}

const erroDe = (e: unknown, padrao: string) => (e instanceof Error ? e.message : padrao);

const chaveDoPedido = (pedidoId: string | null | undefined) =>
  ['comercial-excecao-do-pedido', pedidoId ?? null] as const;

/** Exceções de prazo já pedidas para este pedido, da mais recente para a mais antiga. */
export function useExcecoesDoPedido(pedidoId: string | null | undefined) {
  return useQuery({
    queryKey: chaveDoPedido(pedidoId),
    enabled: !!pedidoId,
    staleTime: 30_000,
    queryFn: async (): Promise<ExcecaoDePrazoDoPedido[]> => {
      const { data, error } = await supabase
        .from('comercial_excecao')
        .select('id, motivo, decisao, observacao, decidido_em, created_at')
        .eq('tipo', 'prazo')
        .eq('referencia_id', pedidoId!)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []).map(linha => ({
        ...linha,
        // O banco deixa `decisao` nula enquanto ninguém decidiu; a UI fala "pendente".
        decisao: (linha.decisao ?? 'pendente') as ExcecaoDePrazoDoPedido['decisao'],
      }));
    },
  });
}

/** Abre um pedido de exceção de prazo para o pedido informado. */
export function usePedirExcecaoDePrazo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ pedidoId, motivo }: { pedidoId: string; motivo: string }) => {
      const texto = motivo.trim();
      if (!texto) throw new Error('Descreva o motivo do pedido de exceção');

      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Não autenticado');

      const { error } = await supabase.from('comercial_excecao').insert({
        tipo: 'prazo',
        referencia_id: pedidoId,
        motivo: texto,
        // `decisao` fica nula de propósito: a policy de insert só aceita pendente.
        solicitado_por: auth.user.id,
      });
      if (error) throw error;
    },
    onSuccess: (_resultado, { pedidoId }) => {
      qc.invalidateQueries({ queryKey: chaveDoPedido(pedidoId) });
      qc.invalidateQueries({ queryKey: ['comercial-excecoes'] });
      qc.invalidateQueries({ queryKey: ['prazo-pontualidade'] });
      toast.success('Pedido de exceção enviado para a gestão comercial');
    },
    onError: e => toast.error(erroDe(e, 'Não foi possível pedir a exceção')),
  });
}
