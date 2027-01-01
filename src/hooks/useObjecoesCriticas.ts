/**
 * Dados reais para os cartões da lateral de /analytics/objections.
 *
 * Carrega as vendas perdidas (para motivo de perda e concorrente citado) e os
 * itens da biblioteca de objeções (para uso e efetividade). Os cálculos ficam
 * em `src/pages/objecoesCriticas.ts`, que tem teste próprio.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { LOST_SALE_STATUSES } from '@/constants';
import type { ItemDaBiblioteca, VendaPerdida } from '@/pages/objecoesCriticas';

/** Perdas dos últimos 90 dias: cobre a janela de 30 dias e a anterior. */
export function useVendasPerdidas(dias = 90) {
  return useQuery<VendaPerdida[]>({
    queryKey: ['objecoes-vendas-perdidas', dias],
    queryFn: async () => {
      const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('sales')
        .select('loss_reason, competitor_name, closed_at, created_at')
        .in('status', LOST_SALE_STATUSES)
        .gte('closed_at', desde)
        .limit(1000);
      if (error) throw error;
      const daVenda = (data ?? []).map(v => ({
        loss_reason: v.loss_reason,
        competitor_name: v.competitor_name,
        // `closed_at` é a data da perda; `created_at` só entra quando a venda
        // foi importada já perdida e nunca recebeu closed_at.
        data: v.closed_at ?? v.created_at,
      }));

      // Orcamento perdido SEM venda ligada (E390): sale_id nulo, entao
      // `sync_quote_to_sale_status` nao tem onde gravar `sales.loss_reason` e a
      // perda so existe em `quotes`. Sem esta consulta o motivo some do painel.
      const { data: orcamentos, error: erroOrcamentos } = await supabase
        .from('quotes')
        .select('rejection_reason, rejected_at, created_at')
        .in('status', ['rejected', 'expired'])
        .is('sale_id', null)
        .is('deleted_at', null)
        .gte('created_at', desde)
        .limit(1000);
      if (erroOrcamentos) throw erroOrcamentos;

      return [
        ...daVenda,
        ...(orcamentos ?? []).map(q => ({
          loss_reason: q.rejection_reason,
          competitor_name: null,
          data: q.rejected_at ?? q.created_at,
        })),
      ];
    },
    staleTime: 5 * 60_000,
  });
}

/** Uso e efetividade registrados na própria biblioteca. */
export function useUsoDaBiblioteca() {
  return useQuery<ItemDaBiblioteca[]>({
    queryKey: ['objecoes-uso-da-biblioteca'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('objections_library')
        .select('objection, usage_count, effectiveness_score')
        .limit(1000);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 5 * 60_000,
  });
}
