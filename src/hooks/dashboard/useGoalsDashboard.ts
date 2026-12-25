import { COMISSAO_PADRAO_PCT } from '@/lib/comissao';
import { useQuery } from '@tanstack/react-query';
import { WON_SALE_STATUSES } from '@/constants';
import { supabase } from '@/integrations/supabase/client';
import {
  startOfMonth,
  endOfMonth,
  differenceInDays,
  format,
  getDaysInMonth,
} from 'date-fns';

interface SalespersonGoalData {
  id: string;
  name: string;
  avatar_url: string | null;
  role: string;
  goalAmount: number;
  currentSales: number;
  progress: number;
  projection: number;
  onTrack: boolean;
  dailyAverage: number;
  requiredDailyAverage: number;
  commissionRate: number;
  currentCommission: number;
  projectedCommission: number;
  predictedAttainment?: number;
  paceStatus?: 'ahead' | 'on_track' | 'behind';
}

interface TeamGoalData {
  totalGoal: number;
  totalSales: number;
  progress: number;
  projection: number;
  onTrack: boolean;
  daysElapsed: number;
  daysRemaining: number;
  dailyAverage: number;
  requiredDailyAverage: number;
  totalCurrentCommission: number;
  totalProjectedCommission: number;
  teamPredictedAttainment?: number;
  salespeople: SalespersonGoalData[];
}

export function useGoalsDashboard() {
  return useQuery({
    queryKey: ['goals-dashboard'],
    queryFn: async (): Promise<TeamGoalData> => {
      const now = new Date();
      const monthStart = startOfMonth(now);
      const monthEnd = endOfMonth(now);
      const currentMonth = format(now, 'yyyy-MM') + '-01';
      const totalDays = getDaysInMonth(now);
      const daysElapsed = differenceInDays(now, monthStart) + 1;
      const daysRemaining = totalDays - daysElapsed;

      // Fetch all data in parallel for better performance
      const [salespeopleResult, goalsResult, salesResult, predictionsResult] =
        await Promise.all([
          supabase
            .from('salespeople')
            .select('id, name, avatar_url, role')
            .eq('is_active', true),
          supabase
            .from('sales_goals')
            .select('salesperson_id, goal_amount')
            .eq('month', currentMonth),
          supabase
            .from('sales')
            .select('salesperson_id, amount')
            .is('deleted_at', null)
            .in('status', [...WON_SALE_STATUSES])
            // Etapa 063: a meta do mes conta a venda que fechou no mes; usar
            // `created_at` jogava no mes corrente negocios abertos meses antes.
            .gte('closed_at', monthStart.toISOString())
            .lte('closed_at', monthEnd.toISOString()),
          supabase
            .from('quota_attainment_predictions')
            .select('*')
            .eq('period_start', currentMonth),
        ]);

      if (salespeopleResult.error) throw salespeopleResult.error;
      if (goalsResult.error) throw goalsResult.error;
      if (salesResult.error) throw salesResult.error;
      if (predictionsResult.error) throw predictionsResult.error;

      const salespeople = salespeopleResult.data || [];

      // Etapa 042 (A-122): a estimativa da tela de Metas passa a usar a taxa que
      // o banco aplica. Antes usava `commission_rate` digitado (padrao 10) contra
      // uma regra de 5 — o vendedor via o dobro do que recebia.
      const { data: taxasDoBanco } = await supabase.rpc(
        'fn_commission_rates_for_salespeople',
        {
          p_ids: salespeople.map(sp => sp.id),
        }
      );
      const taxaPorVendedor = new Map<string, number>(
        ((taxasDoBanco ?? []) as { salesperson_id: string; percentage: number }[]).map(
          r => [r.salesperson_id, Number(r.percentage)]
        )
      );
      const goals = goalsResult.data || [];
      const sales = salesResult.data || [];
      const predictions = predictionsResult.data || [];

      // Calculate per-salesperson data
      const salespeopleData: SalespersonGoalData[] = salespeople.map(sp => {
        const goal = goals.find(g => g.salesperson_id === sp.id);
        const prediction = predictions.find(p => p.salesperson_id === sp.id);
        const goalAmount = goal ? Number(goal.goal_amount) : 0;
        const spSales = sales.filter(s => s.salesperson_id === sp.id);
        const currentSales = spSales.reduce((sum, s) => sum + Number(s.amount), 0);
        const progress = goalAmount > 0 ? (currentSales / goalAmount) * 100 : 0;
        const dailyAverage = daysElapsed > 0 ? currentSales / daysElapsed : 0;
        const projection = dailyAverage * totalDays;
        const requiredDailyAverage =
          daysRemaining > 0 ? (goalAmount - currentSales) / daysRemaining : 0;
        const onTrack = projection >= goalAmount;

        // Commission calculations
        const commissionRate =
          taxaPorVendedor.get(sp.id) ?? COMISSAO_PADRAO_PCT;
        const currentCommission = currentSales * (commissionRate / 100);
        const projectedCommission = projection * (commissionRate / 100);

        return {
          id: sp.id,
          name: sp.name,
          avatar_url: sp.avatar_url,
          role: sp.role,
          goalAmount,
          currentSales,
          progress,
          projection,
          onTrack,
          dailyAverage,
          requiredDailyAverage: Math.max(0, requiredDailyAverage),
          commissionRate,
          currentCommission,
          projectedCommission,
          predictedAttainment: prediction
            ? (Number(prediction.predicted_amount) / (goalAmount || 1)) * 100
            : progress * (totalDays / daysElapsed),
          paceStatus:
            prediction?.risk_level === 'low'
              ? 'ahead'
              : prediction?.risk_level === 'medium'
                ? 'on_track'
                : 'behind',
        };
      });

      // Calculate team totals
      const teamPrediction = predictions.find(
        p => p.salesperson_id === '00000000-0000-0000-0000-000000000000'
      ); // ID fictício para time ou lógica similar
      const totalGoal = salespeopleData.reduce((sum, sp) => sum + sp.goalAmount, 0);
      const totalSales = salespeopleData.reduce((sum, sp) => sum + sp.currentSales, 0);
      const teamProgress = totalGoal > 0 ? (totalSales / totalGoal) * 100 : 0;
      const teamDailyAverage = daysElapsed > 0 ? totalSales / daysElapsed : 0;
      const teamProjection = teamDailyAverage * totalDays;
      const teamRequiredDaily =
        daysRemaining > 0 ? (totalGoal - totalSales) / daysRemaining : 0;

      // Team commission totals
      const totalCurrentCommission = salespeopleData.reduce(
        (sum, sp) => sum + sp.currentCommission,
        0
      );
      const totalProjectedCommission = salespeopleData.reduce(
        (sum, sp) => sum + sp.projectedCommission,
        0
      );

      return {
        totalGoal,
        totalSales,
        progress: teamProgress,
        projection: teamProjection,
        onTrack: teamProjection >= totalGoal,
        daysElapsed,
        daysRemaining,
        dailyAverage: teamDailyAverage,
        requiredDailyAverage: Math.max(0, teamRequiredDaily),
        totalCurrentCommission,
        totalProjectedCommission,
        teamPredictedAttainment: teamPrediction
          ? (Number(teamPrediction.predicted_amount) / (totalGoal || 1)) * 100
          : teamProgress * (totalDays / daysElapsed),
        salespeople: salespeopleData.sort((a, b) => b.progress - a.progress),
      };
    },
    refetchInterval: false, // Optimize: manual refresh or on-stale only
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}
