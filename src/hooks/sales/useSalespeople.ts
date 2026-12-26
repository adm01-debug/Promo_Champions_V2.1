import { COMISSAO_PADRAO_PCT } from '@/lib/comissao';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { WON_SALE_STATUSES } from '@/constants';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfQuarter,
  endOfQuarter,
} from 'date-fns';
import { PeriodFilter } from '@/components/vendedores/PeriodFilter';

export type { PeriodFilter };
export type SalespersonRole = 'sdr' | 'closer' | 'hybrid';

export interface Salesperson {
  id: string;
  name: string;
  email: string | null;
  avatar_url: string | null;
  commission_rate: number;
  is_active: boolean;
  role: SalespersonRole;
  auth_user_id: string | null;
  squad_id?: string | null;
  notify_sales_in_app?: boolean;
  notify_sales_email?: boolean;
}

interface SalespersonWithStats extends Salesperson {
  totalSales: number;
  completedSales: number;
  goalAmount: number;
  goalProgress: number;
  commission: number;
  rank: number;
}

function getDateRange(period: PeriodFilter): { start: Date; end: Date } {
  const now = new Date();
  switch (period) {
    case 'week':
      return {
        start: startOfWeek(now, { weekStartsOn: 1 }),
        end: endOfWeek(now, { weekStartsOn: 1 }),
      };
    case 'month':
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case 'quarter':
      return { start: startOfQuarter(now), end: endOfQuarter(now) };
  }
}

/** Linha de public.bi_vendas_por_status (20261220002500, etapa 165). */
interface AgregadoStatus {
  vendedor_id: string | null;
  status: string;
  deals: number;
  valor: number;
}

export function useSalespeople() {
  return useQuery({
    queryKey: ['salespeople'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('salespeople')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return (data || []).map(sp => ({
        ...sp,
        notify_sales_in_app: sp.notify_sales_in_app ?? true,
        notify_sales_email: sp.notify_sales_email ?? false,
      })) as Salesperson[];
    },
  });
}

export function useSalespeopleRanking(period: PeriodFilter = 'month') {
  const { start, end } = getDateRange(period);

  return useQuery({
    queryKey: ['salespeople_ranking', period],
    queryFn: async () => {
      // Fetch salespeople
      const { data: salespeople, error: spError } = await supabase
        .from('salespeople')
        .select('*')
        .eq('is_active', true);

      if (spError) throw spError;

      // Fetch current month goals (goals are always monthly)
      const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
      const { data: goals, error: goalsError } = await supabase
        .from('sales_goals')
        .select('*')
        .eq('month', currentMonth);

      if (goalsError) throw goalsError;

      // Etapa 165 (A-24): o periodo vem agregado do banco por vendedor, em vez de
      // baixar cada venda ganha com select('*') so para somar aqui.
      const { data: agregado, error: salesError } = await supabase.rpc(
        'bi_vendas_por_status' as never,
        {
          p_desde: start.toISOString(),
          p_ate: end.toISOString(),
          p_statuses: [...WON_SALE_STATUSES],
        } as never
      );

      if (salesError) throw salesError;

      const vendasPorVendedor = new Map<string, { total: number; deals: number }>();
      ((agregado ?? []) as AgregadoStatus[]).forEach(row => {
        if (!row.vendedor_id) return;
        const atual = vendasPorVendedor.get(row.vendedor_id) ?? { total: 0, deals: 0 };
        atual.total += Number(row.valor);
        atual.deals += Number(row.deals);
        vendasPorVendedor.set(row.vendedor_id, atual);
      });

      // Etapa 042 (A-122): a comissao da lista passa a usar a mesma regra que o
      // banco paga. Uma chamada em lote evita N RPCs para N vendedores.
      const idsDosVendedores = (salespeople || []).map(sp => sp.id);
      const { data: taxasDoBanco } = await supabase.rpc(
        'fn_commission_rates_for_salespeople',
        {
          p_ids: idsDosVendedores,
        }
      );
      const taxaPorVendedor = new Map<string, number>(
        ((taxasDoBanco ?? []) as { salesperson_id: string; percentage: number }[]).map(
          r => [r.salesperson_id, Number(r.percentage)]
        )
      );

      // Calculate stats for each salesperson
      const salespeopleWithStats: SalespersonWithStats[] = (salespeople || []).map(sp => {
        const vendasDoVendedor = vendasPorVendedor.get(sp.id) ?? { total: 0, deals: 0 };
        const totalSales = vendasDoVendedor.total;
        const goal = (goals || []).find(g => g.salesperson_id === sp.id);
        const goalAmount = goal ? Number(goal.goal_amount) : 0;

        // Adjust goal based on period
        let adjustedGoal = goalAmount;
        if (period === 'week') {
          adjustedGoal = goalAmount / 4; // ~4 weeks per month
        } else if (period === 'quarter') {
          adjustedGoal = goalAmount * 3; // 3 months per quarter
        }

        const goalProgress = adjustedGoal > 0 ? (totalSales / adjustedGoal) * 100 : 0;
        const taxaEfetiva = taxaPorVendedor.get(sp.id) ?? COMISSAO_PADRAO_PCT;
        const commission = totalSales * (taxaEfetiva / 100);

        return {
          ...sp,
          commission_rate: taxaPorVendedor.get(sp.id) ?? COMISSAO_PADRAO_PCT,
          totalSales,
          completedSales: vendasDoVendedor.deals,
          goalAmount: adjustedGoal,
          goalProgress,
          commission,
          rank: 0,
          notify_sales_in_app: sp.notify_sales_in_app ?? true,
          notify_sales_email: sp.notify_sales_email ?? false,
        };
      });

      // Sort by total sales and assign ranks
      salespeopleWithStats.sort((a, b) => b.totalSales - a.totalSales);
      salespeopleWithStats.forEach((sp, index) => {
        sp.rank = index + 1;
      });

      return salespeopleWithStats;
    },
  });
}

export function useUpdateSalesperson(onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<Salesperson>) => {
      const { data, error } = await supabase
        .from('salespeople')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salespeople'] });
      queryClient.invalidateQueries({ queryKey: ['salespeople_ranking'] });
      onSuccess?.();
      toast.success('Vendedor atualizado!');
    },
    onError: (e: Error) => toast.error('Erro ao atualizar: ' + e.message),
  });
}
