import { differenceInDays, endOfMonth, format, parseISO } from 'date-fns';
import { isWonSaleStatus } from '@/constants';

/** Campos de uma venda usados apenas para calcular as metricas do painel. */
type VendaMetrica = {
  amount: number | string;
  status: string;
  category: string;
  created_at: string;
};

type SalespersonMetrica = { commission_rate?: number | null } | null | undefined;

export type EntradaMetricasPainelVendedor<T extends VendaMetrica = VendaMetrica> = {
  salesperson: SalespersonMetrica;
  goal: number;
  currentSales: T[];
  previousSales: T[];
  allSales: T[];
};

/**
 * Todo o calculo do painel do vendedor, extraido da pagina para manter o
 * componente de UI dentro do limite de complexidade do lint.
 */
export const calcularMetricasPainelVendedor = <T extends VendaMetrica>({
  salesperson,
  goal,
  currentSales,
  previousSales,
  allSales,
}: EntradaMetricasPainelVendedor<T>) => {
  const completedSales = currentSales.filter(s => isWonSaleStatus(s.status));
  const totalRevenue = completedSales.reduce((sum, s) => sum + Number(s.amount), 0);
  const previousRevenue = previousSales
    .filter(s => isWonSaleStatus(s.status))
    .reduce((sum, s) => sum + Number(s.amount), 0);
  const revenueChange =
    previousRevenue > 0 ? ((totalRevenue - previousRevenue) / previousRevenue) * 100 : 0;
  const goalProgress = goal > 0 ? (totalRevenue / goal) * 100 : 0;
  const commission = (totalRevenue * (salesperson?.commission_rate || 0)) / 100;
  const pendingSales = currentSales.filter(
    s => s.status === 'pending' || s.status === 'negotiation'
  );
  const pipelineValue = pendingSales.reduce((sum, s) => sum + Number(s.amount), 0);

  const salesByDay: Record<string, number> = {};
  completedSales.forEach(sale => {
    const day = format(parseISO(sale.created_at), 'dd/MM');
    salesByDay[day] = (salesByDay[day] || 0) + Number(sale.amount);
  });
  const chartData = Object.entries(salesByDay).map(([day, value]) => ({ day, value }));

  const salesByCategory: Record<string, number> = {};
  completedSales.forEach(sale => {
    salesByCategory[sale.category] =
      (salesByCategory[sale.category] || 0) + Number(sale.amount);
  });
  const categoryData = Object.entries(salesByCategory).map(([name, value]) => ({
    name,
    value,
  }));

  const recentDeals = allSales.slice(0, 5);
  const staleTasks = pendingSales.filter(
    sale => differenceInDays(new Date(), parseISO(sale.created_at)) >= 3
  );
  const daysRemaining = differenceInDays(endOfMonth(new Date()), new Date());
  const dailyRequired =
    goal > 0 && daysRemaining > 0
      ? Math.max(0, (goal - totalRevenue) / daysRemaining)
      : 0;

  return {
    totalRevenue,
    revenueChange,
    goalProgress,
    commission,
    pipelineValue,
    chartData,
    categoryData,
    recentDeals,
    staleTasks,
    daysRemaining,
    dailyRequired,
  };
};
