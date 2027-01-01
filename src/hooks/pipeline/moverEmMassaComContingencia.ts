import { supabase } from '@/integrations/supabase/client';
import {
  planejarMovimentoEmMassa,
  rpcInexistente,
  type TransicaoDeStatus,
} from '@/lib/pipeline/moverEmMassa';

export interface ResultadoDoLote {
  p_updated: number;
  p_skipped: Array<{ sale_id: string; motivo: string }>;
}

/**
 * Move vendas de etapa em lote.
 *
 * 1. Caminho canônico: bulk_transition_sale_status (valida transição e dono
 *    por venda via transition_sale_status; devolve as ignoradas).
 * 2. Contingência, só quando a RPC acima não existe no banco (migration ainda
 *    não aplicada): filtra aqui as vendas barradas por status_transitions e
 *    envia as restantes a bulk_update_deal_stages. Essa RPC é SECURITY
 *    INVOKER, então a RLS de sales e o trigger enforce_status_transition
 *    continuam valendo; o filtro prévio evita que UMA transição inválida
 *    aborte o lote inteiro. Não é um atalho para contornar a validação.
 */
export async function moverEmMassaComContingencia(
  saleIds: string[],
  newStage: string,
  lossReason?: string
): Promise<ResultadoDoLote> {
  const { data, error } = await supabase.rpc(
    'bulk_transition_sale_status' as never,
    {
      p_sale_ids: saleIds,
      p_new_status: newStage,
      p_loss_reason: lossReason ?? null,
    } as never
  );
  if (!error) {
    const row = (Array.isArray(data) ? data[0] : data) as ResultadoDoLote | null;
    return { p_updated: row?.p_updated ?? 0, p_skipped: row?.p_skipped ?? [] };
  }
  if (!rpcInexistente(error)) throw error;

  const [vendas, transicoes] = await Promise.all([
    // chunked-in-safe: saleIds vem da seleção em massa do funil (dezenas de cards, não milhares)
    supabase.from('sales').select('id, status').in('id', saleIds),
    supabase
      .from('status_transitions')
      .select('status_origem, status_destino')
      .eq('entity', 'sales'),
  ]);
  if (vendas.error) throw vendas.error;
  if (transicoes.error) throw transicoes.error;

  const plano = planejarMovimentoEmMassa(
    vendas.data ?? [],
    saleIds,
    newStage,
    (transicoes.data ?? []) as TransicaoDeStatus[]
  );
  if (plano.permitidas.length === 0) {
    return { p_updated: 0, p_skipped: plano.bloqueadas };
  }

  const { data: atualizadas, error: erroUpdate } = await supabase.rpc(
    'bulk_update_deal_stages',
    { p_deal_ids: plano.permitidas, p_new_stage: newStage }
  );
  if (erroUpdate) throw erroUpdate;
  return { p_updated: Number(atualizadas ?? 0), p_skipped: plano.bloqueadas };
}
