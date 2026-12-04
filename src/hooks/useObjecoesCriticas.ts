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
        .gte('created_at', desde)
        .limit(1000);
      if (error) throw error;
      return (data ?? []).map(v => ({
        loss_reason: v.loss_reason,
        competitor_name: v.competitor_name,
        // `closed_at` é a data da perda; `created_at` só entra quando a venda
        // foi importada já perdida e nunca recebeu closed_at.
        data: v.closed_at ?? v.created_at,
      }));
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
