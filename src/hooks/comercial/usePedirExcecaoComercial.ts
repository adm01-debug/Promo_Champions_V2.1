import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { ESPERANDO_AUTORIZACAO } from '@/lib/quotes/regrasDoOrcamento';

/**
 * Pedido de exceção da política comercial, feito a partir de um pedido.
 *
 * O banco já tinha a mesa posta e ninguém sentava nela: a policy
 * `comercial_excecao_insert` exige `solicitado_por = auth.uid()` com decisão
 * pendente, as filas em /politica-prazo e /politica-frete decidem, o trigger
 * grava a trilha e `prazo_pontualidade_painel` conta as exceções ao lado do
 * atraso por fornecedor. Faltava só a porta de entrada.
 */

/** `prazo` e `frete` nascem de um pedido; `pedido_minimo`, de um orçamento em rascunho. */
export type TipoDeExcecao = 'prazo' | 'frete' | 'pedido_minimo';

export interface ExcecaoComercialDoPedido {
  id: string;
  motivo: string;
  decisao: 'pendente' | 'aprovada' | 'recusada';
  observacao: string | null;
  decidido_em: string | null;
  created_at: string;
}

/** As recusas do banco vêm como "[CODIGO] texto": só o texto é para o usuário. */
const erroDe = (e: unknown, padrao: string) => {
  const mensagem = (e as { message?: string } | null)?.message ?? '';
  return mensagem.replace(/^\[[A-Z_]+\]\s*/, '') || padrao;
};

export const chaveDaExcecaoDoPedido = (
  tipo: TipoDeExcecao,
  pedidoId: string | null | undefined
) => ['comercial-excecao-do-pedido', tipo, pedidoId ?? null] as const;

export async function buscarExcecoesDoPedido(
  tipo: TipoDeExcecao,
  pedidoId: string
): Promise<ExcecaoComercialDoPedido[]> {
  const { data, error } = await supabase
    .from('comercial_excecao')
    .select('id, motivo, decisao, observacao, decidido_em, created_at')
    .eq('tipo', tipo)
    .eq('referencia_id', pedidoId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data ?? []).map(linha => ({
    ...linha,
    // O banco deixa `decisao` nula enquanto ninguém decidiu; a UI fala "pendente".
    decisao: (linha.decisao ?? 'pendente') as ExcecaoComercialDoPedido['decisao'],
  }));
}

/** Exceções já pedidas para este pedido, da mais recente para a mais antiga. */
export function useExcecoesDoPedido(
  tipo: TipoDeExcecao,
  pedidoId: string | null | undefined
) {
  return useQuery({
    queryKey: chaveDaExcecaoDoPedido(tipo, pedidoId),
    enabled: !!pedidoId,
    staleTime: 30_000,
    queryFn: () => buscarExcecoesDoPedido(tipo, pedidoId!),
  });
}

/** Abre um pedido de exceção para o pedido informado. */
export function usePedirExcecaoComercial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      tipo,
      pedidoId,
      motivo,
    }: {
      tipo: TipoDeExcecao;
      pedidoId: string;
      motivo: string;
    }) => {
      const texto = motivo.trim();
      if (!texto) throw new Error('Descreva o motivo do pedido de exceção');

      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Não autenticado');

      const { error } = await supabase.from('comercial_excecao').insert({
        tipo,
        referencia_id: pedidoId,
        motivo: texto,
        // `decisao` fica nula de propósito: a policy de insert só aceita pendente.
        solicitado_por: auth.user.id,
      });
      if (error) throw error;
    },
    onSuccess: (_resultado, { tipo, pedidoId }) => {
      qc.invalidateQueries({ queryKey: chaveDaExcecaoDoPedido(tipo, pedidoId) });
      qc.invalidateQueries({ queryKey: ['comercial-excecoes'] });
      qc.invalidateQueries({ queryKey: ['prazo-pontualidade'] });
      toast.success(
        tipo === 'pedido_minimo'
          ? ESPERANDO_AUTORIZACAO
          : 'Pedido de exceção enviado para a gestão comercial'
      );
    },
    onError: e => toast.error(erroDe(e, 'Não foi possível pedir a exceção')),
  });
}
