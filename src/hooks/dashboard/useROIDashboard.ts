import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useMemo } from 'react';
import { isWonSaleStatus } from '@/constants';

interface SalespersonROI {
  id: string;
  name: string;
  role: string;
  commission_rate: number;
  // Revenue metrics
  totalRevenue: number;
  totalDeals: number;
  wonDeals: number;
  avgDealSize: number;
  // Cost metrics
  estimatedCost: number;
  commissionPaid: number;
  // ROI metrics
  roi: number;
  ltv: number;
  cac: number;
  paybackDays: number;
  revenuePerDay: number;
  // Activity efficiency
  activitiesCount: number;
  revenuePerActivity: number;
  conversionRate: number;
}

interface ROISummary {
  totalRevenue: number;
  totalCosts: number;
  overallROI: number;
  avgCAC: number;
  avgLTV: number;
  avgPayback: number;
  bestPerformer: SalespersonROI | null;
  worstPerformer: SalespersonROI | null;
}

/**
 * Premissas do calculo. Antes eram literais no codigo (`BASE_SALARY_MONTHLY =
 * 3500` e `ltv = ticket medio * 2.5`); a tela decidia contratacao com numero
 * que ninguem conseguia explicar. Agora vivem em `public.app_config`
 * (chaves `roi.base_salary_monthly` e `roi.ltv_repeat_factor`).
 */
export interface ROIAssumptions {
  baseSalaryMonthly: number;
  ltvRepeatFactor: number;
  /** `true` quando os valores vieram de `app_config`; `false` no fallback. */
  fromConfig: boolean;
}

export const ROI_ASSUMPTION_DEFAULTS = {
  baseSalaryMonthly: 3500,
  ltvRepeatFactor: 2.5,
} as const;

const ROI_CONFIG_KEYS = ['roi.base_salary_monthly', 'roi.ltv_repeat_factor'] as const;

function toPositiveNumber(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Le as premissas de `app_config`. Se a leitura falhar, devolve os defaults com
 * `fromConfig: false` — a tela mostra que a premissa nao foi configurada em vez
 * de mentir que veio do banco.
 */
export function useRoiAssumptions() {
  return useQuery({
    queryKey: ['app-config', 'roi'],
    queryFn: async (): Promise<ROIAssumptions> => {
      const { data, error } = await supabase
        .from('app_config' as never)
        .select('key, value')
        .in('key', [...ROI_CONFIG_KEYS]);

      if (error) throw error;

      const rows = (data ?? []) as { key: string; value: unknown }[];
      const byKey = new Map(rows.map(r => [r.key, r.value]));

      const baseSalaryMonthly =
        toPositiveNumber(byKey.get('roi.base_salary_monthly')) ??
        ROI_ASSUMPTION_DEFAULTS.baseSalaryMonthly;
      const ltvRepeatFactor =
        toPositiveNumber(byKey.get('roi.ltv_repeat_factor')) ??
        ROI_ASSUMPTION_DEFAULTS.ltvRepeatFactor;

      return {
        baseSalaryMonthly,
        ltvRepeatFactor,
        fromConfig: rows.length > 0,
      };
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  });
}

export function useROIDashboard(periodMonths: number = 3) {
  // `?? defaults` de proposito: sem configuracao (ou com a leitura falhando) o
  // ROI continua sendo calculado como antes, agora dizendo qual premissa usou.
  const { data: premissas } = useRoiAssumptions();
  const assumptions = useMemo<ROIAssumptions>(
    () => premissas ?? { ...ROI_ASSUMPTION_DEFAULTS, fromConfig: false },
    [premissas]
  );

  const startDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - periodMonths);
    return d.toISOString();
  }, [periodMonths]);

  const {
    data: salespeople,
    isLoading: loadingSalespeople,
    isError: erroSalespeople,
    refetch: recarregarSalespeople,
  } = useQuery({
    queryKey: ['roi-salespeople'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('salespeople')
        .select('id, name, role, commission_rate, is_active, created_at')
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
  });

  const {
    data: sales,
    isLoading: loadingSales,
    isError: erroSales,
    refetch: recarregarSales,
  } = useQuery({
    queryKey: ['roi-sales', startDate],
    queryFn: async () => {
      // Venda apagada (soft delete) NAO pode entrar no ROI: sem o filtro
      // `deleted_at is null` o faturamento, o CAC e o LTV do vendedor
      // somavam negocio que o time ja excluiu. Mesmo filtro da consulta de
      // activities abaixo e do biService.ts.
      const { data, error } = await supabase
        .from('sales')
        .select('id, salesperson_id, amount, status, created_at')
        .is('deleted_at', null)
        .gte('created_at', startDate);
      if (error) throw error;
      return data || [];
    },
  });

  const {
    data: activities,
    isLoading: loadingActivities,
    isError: erroActivities,
    refetch: recarregarActivities,
  } = useQuery({
    queryKey: ['roi-activities', startDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('activities')
        .select('id, salesperson_id, activity_type, outcome')
        .is('deleted_at', null)
        .gte('created_at', startDate);
      if (error) throw error;
      return data || [];
    },
  });

  const roiData = useMemo((): SalespersonROI[] => {
    if (!salespeople || !sales || !activities) return [];


    return salespeople
      .map(sp => {
        const spSales = sales.filter(s => s.salesperson_id === sp.id);
        const wonSales = spSales.filter(s => isWonSaleStatus(s.status));
        const totalRevenue = wonSales.reduce((sum, s) => sum + (s.amount || 0), 0);
        const spActivities = activities.filter(a => a.salesperson_id === sp.id);

        const commissionPaid = totalRevenue * ((sp.commission_rate || 10) / 100);
        const estimatedCost = assumptions.baseSalaryMonthly * periodMonths + commissionPaid;

        const roi =
          estimatedCost > 0 ? ((totalRevenue - estimatedCost) / estimatedCost) * 100 : 0;

        // CAC: cost to acquire each client (approx by won deals)
        const cac = wonSales.length > 0 ? estimatedCost / wonSales.length : 0;

        // LTV: average deal value (simplified)
        const avgDealSize = wonSales.length > 0 ? totalRevenue / wonSales.length : 0;
        const ltv = avgDealSize * assumptions.ltvRepeatFactor;

        // Payback: how many days to recover cost
        const daysInPeriod = periodMonths * 30;
        const revenuePerDay = daysInPeriod > 0 ? totalRevenue / daysInPeriod : 0;
        const paybackDays =
          revenuePerDay > 0 ? Math.round(estimatedCost / revenuePerDay) : 999;

        const conversionRate =
          spSales.length > 0 ? (wonSales.length / spSales.length) * 100 : 0;
        const revenuePerActivity =
          spActivities.length > 0 ? totalRevenue / spActivities.length : 0;

        return {
          id: sp.id,
          name: sp.name,
          role: sp.role || 'closer',
          commission_rate: sp.commission_rate || 0.1,
          totalRevenue,
          totalDeals: spSales.length,
          wonDeals: wonSales.length,
          avgDealSize,
          estimatedCost,
          commissionPaid,
          roi,
          ltv,
          cac,
          paybackDays,
          revenuePerDay,
          activitiesCount: spActivities.length,
          revenuePerActivity,
          conversionRate,
        };
      })
      .sort((a, b) => b.roi - a.roi);
  }, [salespeople, sales, activities, periodMonths, assumptions]);

  const summary = useMemo((): ROISummary => {
    if (!roiData.length) {
      return {
        totalRevenue: 0,
        totalCosts: 0,
        overallROI: 0,
        avgCAC: 0,
        avgLTV: 0,
        avgPayback: 0,
        bestPerformer: null,
        worstPerformer: null,
      };
    }

    const totalRevenue = roiData.reduce((s, r) => s + r.totalRevenue, 0);
    const totalCosts = roiData.reduce((s, r) => s + r.estimatedCost, 0);
    const overallROI =
      totalCosts > 0 ? ((totalRevenue - totalCosts) / totalCosts) * 100 : 0;
    const avgCAC = roiData.reduce((s, r) => s + r.cac, 0) / roiData.length;
    const avgLTV = roiData.reduce((s, r) => s + r.ltv, 0) / roiData.length;
    const avgPayback = roiData.reduce((s, r) => s + r.paybackDays, 0) / roiData.length;

    return {
      totalRevenue,
      totalCosts,
      overallROI,
      avgCAC,
      avgLTV,
      avgPayback,
      bestPerformer: roiData[0] || null,
      worstPerformer: roiData[roiData.length - 1] || null,
    };
  }, [roiData]);

  return {
    roiData,
    summary,
    assumptions,
    isLoading: loadingSalespeople || loadingSales || loadingActivities,
    // Sem `isError` a tela lia summary zerado (linhas 168-177) como ROI 0%,
    // CAC R$ 0 e LTV R$ 0, numero que o dono usa para justificar comissao.
    isError: erroSalespeople || erroSales || erroActivities,
    refetch: () => {
      void recarregarSalespeople();
      void recarregarSales();
      void recarregarActivities();
    },
  };
}
