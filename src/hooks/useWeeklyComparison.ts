import { useQuery } from '@tanstack/react-query';
import { isWonSaleStatus } from '@/constants';
import { supabase } from '@/integrations/supabase/client';
import { startOfWeek, subWeeks, endOfWeek } from 'date-fns';

export interface WeeklyMetrics {
  revenue: number;
  salesCount: number;
  conversionRate: number;
  avgTicket: number;
  activitiesCount: number;
  newClients: number;
}

/**
 * Primeiro erro entre os resultados das consultas da semana.
 *
 * Antes o hook ignorava `.error` e caia em `|| []`, devolvendo um objeto de
 * zeros: uma falha de permissao ou de rede aparecia na tela como 'semana sem
 * nenhuma venda'. Agora o erro sobe e a tela mostra estado de erro.
 */
export function primeiroErroDeConsulta(resultados: { error: unknown }[]): unknown | null {
  return resultados.find(r => r.error)?.error ?? null;
}

export interface VendaDaSemana {
  id: string;
  amount: number | null;
  status: string | null;
  created_at: string;
  closed_at: string | null;
}

/**
 * Data que posiciona a venda na semana: `closed_at` quando existe (data real de
 * fechamento, carimbada por `trg_sales_stamp_closed_at`), senao `created_at`
 * (venda ainda aberta, ou importada ja fechada sem o selo). Mesmo critério de
 * useObjecoesCriticas.ts:32 e useResumoDeCompras.ts:59.
 *
 * Antes o hook media a semana por `created_at`, então uma venda cadastrada em
 * janeiro e fechada nesta semana nao entrava na receita da semana, e uma
 * cadastrada nesta semana contava mesmo sem ter fechado.
 */
export function dataDeReferencia(venda: {
  created_at: string;
  closed_at: string | null;
}): string {
  return venda.closed_at ?? venda.created_at;
}

/** Vendas cuja data de referencia cai dentro da janela [inicio, fim]. */
export function vendasNaJanela<
  T extends { created_at: string; closed_at: string | null },
>(vendas: T[], inicio: Date, fim: Date): T[] {
  const de = inicio.getTime();
  const ate = fim.getTime();
  return vendas.filter(venda => {
    const quando = new Date(dataDeReferencia(venda)).getTime();
    return Number.isFinite(quando) && quando >= de && quando <= ate;
  });
}

/**
 * Metricas da semana. Receita e numero de vendas saem das vendas GANHAS cuja
 * data de referencia cai na janela; a conversao usa como base todas as vendas
 * posicionadas na mesma janela.
 */
export function metricasDaSemana(
  vendas: VendaDaSemana[],
  atividades: { id: string }[],
  clientes: { id: string }[],
  inicio: Date,
  fim: Date
): WeeklyMetrics {
  const daSemana = vendasNaJanela(vendas, inicio, fim);
  const ganhas = daSemana.filter(v => isWonSaleStatus(v.status));
  const revenue = ganhas.reduce((soma, v) => soma + Number(v.amount || 0), 0);
  const salesCount = ganhas.length;
  return {
    revenue,
    salesCount,
    conversionRate: daSemana.length > 0 ? (salesCount / daSemana.length) * 100 : 0,
    avgTicket: salesCount > 0 ? revenue / salesCount : 0,
    activitiesCount: atividades.length,
    newClients: clientes.length,
  };
}

export function useWeeklyComparison() {
  return useQuery({
    queryKey: ['weekly-comparison'],
    queryFn: async () => {
      const now = new Date();
      const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 });
      const lastWeekStart = startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
      const lastWeekEnd = endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });

      const [
        thisSales,
        lastSales,
        thisActivities,
        lastActivities,
        thisClients,
        lastClients,
      ] = await Promise.all([
        // As duas consultas de `sales` trazem um superconjunto da semana (venda
        // fechada OU cadastrada a partir do inicio da janela); quem decide o
        // que entra e `vendasNaJanela`, pela data de referencia. `deleted_at`
        // null: venda excluida logicamente nao conta como receita da semana.
        supabase
          .from('sales')
          .select('id, amount, status, created_at, closed_at')
          .is('deleted_at', null)
          .or(
            `closed_at.gte.${thisWeekStart.toISOString()},created_at.gte.${thisWeekStart.toISOString()}`
          ),
        supabase
          .from('sales')
          .select('id, amount, status, created_at, closed_at')
          .is('deleted_at', null)
          .or(
            `closed_at.gte.${lastWeekStart.toISOString()},created_at.gte.${lastWeekStart.toISOString()}`
          )
          .lte('created_at', lastWeekEnd.toISOString()),
        supabase
          .from('activities')
          .select('id')
          .is('deleted_at', null)
          .gte('created_at', thisWeekStart.toISOString()),
        supabase
          .from('activities')
          .select('id')
          .is('deleted_at', null)
          .gte('created_at', lastWeekStart.toISOString())
          .lte('created_at', lastWeekEnd.toISOString()),
        supabase
          .from('clients')
          .select('id')
          .gte('created_at', thisWeekStart.toISOString()),
        supabase
          .from('clients')
          .select('id')
          .gte('created_at', lastWeekStart.toISOString())
          .lte('created_at', lastWeekEnd.toISOString()),
      ]);

      const erro = primeiroErroDeConsulta([
        thisSales,
        lastSales,
        thisActivities,
        lastActivities,
        thisClients,
        lastClients,
      ]);
      if (erro) throw erro;

      return {
        currentWeek: metricasDaSemana(
          thisSales.data || [],
          thisActivities.data || [],
          thisClients.data || [],
          thisWeekStart,
          now
        ),
        previousWeek: metricasDaSemana(
          lastSales.data || [],
          lastActivities.data || [],
          lastClients.data || [],
          lastWeekStart,
          lastWeekEnd
        ),
      };
    },
    staleTime: 5 * 60 * 1000,
  });
}
