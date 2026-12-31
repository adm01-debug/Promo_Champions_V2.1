import { COMISSAO_PADRAO_PCT } from '@/lib/comissao';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/supabase/fetchAllRows';
import { useMemo } from 'react';
import { isWonSaleStatus } from '@/constants';
import { CHAVES_PREMISSAS_ROI, lerPremissasROI } from '@/lib/roiPremissas';
import { useCommissionRates } from '@/hooks/sales/useCommissionRate';

interface SalespersonROI {
  id: string;
  name: string;
  role: string;
  commission_rate: number;
  /** De onde veio a taxa acima: regra vigente no banco ou cadastro do vendedor. */
  commissionRateSource: 'regra' | 'padrao';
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

export function useROIDashboard(periodMonths: number = 3) {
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
      return fetchAllRows<{
        id: string;
        salesperson_id: string | null;
        activity_type: string;
        outcome: string | null;
      }>(
        (from, to) =>
          supabase
            .from('activities')
            .select('id, salesperson_id, activity_type, outcome')
            .is('deleted_at', null)
            .gte('created_at', startDate)
            .range(from, to),
        { label: 'useROIDashboard/activities' },
      );
    },
  });

  // Premissas do ROI vem de public.app_config (etapa 119): salario base e fator
  // de LTV eram fixos aqui e decidiam contratacao. Erro de leitura NAO derruba a
  // tela — cai no padrao declarado e a tela mostra qual premissa foi usada.
  const { data: configPremissas } = useQuery({
    queryKey: ['app-config', 'roi-premissas'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_config' as never)
        .select('key, value')
        .in('key', [...CHAVES_PREMISSAS_ROI]);
      if (error) throw error;
      return (data ?? []) as Array<{ key: string; value: unknown }>;
    },
    staleTime: 5 * 60 * 1000,
  });

  const premissasLidas = useMemo(
    () => lerPremissasROI(configPremissas),
    [configPremissas]
  );

  // Etapa 042 (A-122): a comissao que entra no custo do ROI passa a ser a taxa
  // que o banco paga, resolvida em lote por `fn_commission_rates_for_salespeople`.
  // Antes era `salespeople.commission_rate` digitado a mao (padrao 10 contra
  // regra de 5): custo, ROI, CAC e payback saiam do dobro da comissao real.
  const idsDosVendedores = useMemo(
    () => (salespeople ?? []).map(sp => sp.id),
    [salespeople]
  );
  const {
    data: taxasDoBanco,
    isLoading: loadingTaxas,
    isError: erroTaxas,
    refetch: recarregarTaxas,
  } = useCommissionRates(idsDosVendedores);

  const roiData = useMemo((): SalespersonROI[] => {
    if (!salespeople || !sales || !activities) return [];

    const { salarioBaseMensal, multiplicadorLtv } = premissasLidas.premissas;

    return salespeople
      .map(sp => {
        const spSales = sales.filter(s => s.salesperson_id === sp.id);
        const wonSales = spSales.filter(s => isWonSaleStatus(s.status));
        const totalRevenue = wonSales.reduce((sum, s) => sum + (s.amount || 0), 0);
        const spActivities = activities.filter(a => a.salesperson_id === sp.id);

        // Fora do mapa = nenhuma regra ativa casa com o vendedor. Nao e 0%:
        // entra com o padrao de 4% e a tela avisa.
        const taxaDaRegra = taxasDoBanco?.get(sp.id);
        const commissionRateSource: 'regra' | 'padrao' =
          taxaDaRegra == null ? 'padrao' : 'regra';
        const commissionRate = taxaDaRegra ?? COMISSAO_PADRAO_PCT;

        const commissionPaid = totalRevenue * (commissionRate / 100);
        const estimatedCost = salarioBaseMensal * periodMonths + commissionPaid;

        const roi =
          estimatedCost > 0 ? ((totalRevenue - estimatedCost) / estimatedCost) * 100 : 0;

        // CAC: cost to acquire each client (approx by won deals)
        const cac = wonSales.length > 0 ? estimatedCost / wonSales.length : 0;

        // LTV: average deal value (simplified)
        const avgDealSize = wonSales.length > 0 ? totalRevenue / wonSales.length : 0;
        const ltv = avgDealSize * multiplicadorLtv;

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
          commission_rate: commissionRate,
          commissionRateSource,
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
  }, [salespeople, sales, activities, periodMonths, premissasLidas, taxasDoBanco]);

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
    // A tela mostra a premissa usada: ROI calculado sobre salario ou fator de
    // LTV errado e numero que justifica decisao de contratacao.
    premissas: premissasLidas,
    // Quantos vendedores entraram no ROI com a taxa do cadastro em vez da regra
    // vigente, e se a leitura da regra falhou. A tela avisa em vez de deixar o
    // dono ler como "esta e a comissao que eu pago".
    comissao: {
      semRegra: roiData.filter(r => r.commissionRateSource === 'padrao').length,
      total: roiData.length,
      falhou: erroTaxas,
    },
    isLoading: loadingSalespeople || loadingSales || loadingActivities || loadingTaxas,
    // Sem `isError` a tela lia summary zerado (linhas 168-177) como ROI 0%,
    // CAC R$ 0 e LTV R$ 0, numero que o dono usa para justificar comissao.
    isError: erroSalespeople || erroSales || erroActivities,
    refetch: () => {
      void recarregarSalespeople();
      void recarregarSales();
      void recarregarActivities();
      void recarregarTaxas();
    },
  };
}
