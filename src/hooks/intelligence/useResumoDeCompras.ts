/**
 * Indicadores reais do cabecalho e do grafico do hub de Inteligencia de Compras.
 *
 * POR QUE ISSO EXISTE
 *
 * `PurchaseIntelligenceHub.tsx` mostrava "Score Medio 88.4" com o selo "Alta
 * Precisao", "Retencao IA 92%" com "+4.2% mes" e um grafico "Resumo Financeiro
 * Mensal" com Jan a Jun fixos no codigo. Nenhum numero vinha do banco, ao lado
 * de blocos que vinham — o que faz o usuario acreditar nos tres.
 *
 * Aqui as vendas ganhas sao carregadas uma vez e os calculos ficam em
 * `resumoFinanceiro.ts` (modulo puro, com teste). Quando um cliente esta
 * selecionado o recorte e dele; sem cliente, e a carteira inteira.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { WON_SALE_STATUSES } from '@/constants';
import {
  mediaDeScore,
  resumoMensal,
  taxaDeRecompra,
  type MesDoResumo,
  type Recompra,
  type VendaDoResumo,
} from '@/components/purchase-intelligence/resumoFinanceiro';

export interface ResumoDeCompras {
  /** Media de `ai_prediction_score`; `null` quando nenhuma venda tem score. */
  score: number | null;
  /** Quantas vendas tinham score — o cartao precisa dizer a base. */
  vendasComScore: number;
  recompra: Recompra;
  meses: MesDoResumo[];
}

export function useResumoDeCompras(clientId?: string) {
  return useQuery<ResumoDeCompras>({
    queryKey: ['resumo-de-compras', clientId ?? 'todos'],
    queryFn: async () => {
      let consulta = supabase
        .from('sales')
        .select(
          'client_id, client_name, amount, status, ai_prediction_score, closed_at, created_at'
        )
        .in('status', WON_SALE_STATUSES);

      if (clientId) consulta = consulta.eq('client_id', clientId);

      const { data, error } = await consulta;
      if (error) throw error;

      const vendas: VendaDoResumo[] = (data ?? []).map(v => ({
        client_id: v.client_id,
        client_name: v.client_name,
        amount: v.amount,
        // `closed_at` e a data do fechamento; `created_at` so entra quando a
        // venda foi importada ja ganha e nunca recebeu closed_at.
        data: v.closed_at ?? v.created_at,
        ai_prediction_score: v.ai_prediction_score,
      }));

      return {
        score: mediaDeScore(vendas),
        vendasComScore: vendas.filter(
          v =>
            typeof v.ai_prediction_score === 'number' &&
            Number.isFinite(v.ai_prediction_score)
        ).length,
        recompra: taxaDeRecompra(vendas),
        meses: resumoMensal(vendas, 6),
      };
    },
    staleTime: 5 * 60_000,
  });
}
