import { differenceInDays, parseISO, format, subDays } from 'date-fns';
import type { SalespersonPerformanceData } from '@/types/bi';
import { STAGE_PROBABILITY_FALLBACK } from '@/lib/stageProbabilities';
import { isWonSaleStatus } from '@/constants';

// Types used in helpers
interface SaleRecord {
  id?: string;
  salesperson_id?: string | null;
  amount: number;
  status: string;
  category?: string | null;
  source?: string | null;
  created_at: string;
}

interface GoalRecord {
  salesperson_id: string;
  goal_amount: number;
}

interface ActivityRecord {
  salesperson_id?: string | null;
  activity_type: string;
  created_at?: string;
}

interface SalespersonRecord {
  id: string;
  name: string;
  avatar_url: string | null;
  role: string;
}

// --- GESTOR HELPERS ---

/**
 * Primeiro erro entre os resultados das consultas do BI.
 *
 * Antes o biService ignorava `.error` de cada consulta e caia em `|| []`:
 * uma falha de RLS ou de rede virava time sem receita, pipeline zerado e
 * meta 0% na tela do gestor. Mesmo tratamento de
 * useWeeklyComparison.ts:22.
 */
export function primeiroErroDeConsulta(resultados: { error: unknown }[]): unknown | null {
  return resultados.find(r => r.error)?.error ?? null;
}

export function buildSalespeoplePerformance(
  salespeople: SalespersonRecord[],
  completedSales: SaleRecord[],
  allCurrentSales: SaleRecord[],
  goals: GoalRecord[],
  activities: ActivityRecord[]
): SalespersonPerformanceData[] {
  return salespeople
    .map(sp => {
      const spCompleted = completedSales.filter(s => s.salesperson_id === sp.id);
      const spAll = allCurrentSales.filter(s => s.salesperson_id === sp.id);
      const spGoal = goals.find(g => g.salesperson_id === sp.id)?.goal_amount || 0;
      const spActivities = activities.filter(a => a.salesperson_id === sp.id);

      const revenue = spCompleted.reduce((sum, s) => sum + Number(s.amount), 0);
      const deals = spCompleted.length;

      return {
        id: sp.id,
        name: sp.name,
        avatar_url: sp.avatar_url,
        role: sp.role,
        revenue,
        deals,
        conversionRate: spAll.length > 0 ? (deals / spAll.length) * 100 : 0,
        goalProgress: spGoal > 0 ? (revenue / spGoal) * 100 : 0,
        avgTicket: deals > 0 ? revenue / deals : 0,
        activities: spActivities.length,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

/**
 * Etapas do funil do BI, na ordem em que a tela mostra.
 *
 * Espelha SALE_STATUS_TO_STAGE (usePipeline.ts:88): `pending`, `lead` e
 * `prospecting` sao a primeira etapa do board, logo contam juntos aqui. A
 * chave segue 'pending' porque e ela que STAGE_LABELS rotula como 'Lead'.
 *
 * Antes cada compute listava ['pending','qualified','proposal','negotiation']
 * na mao, então venda com status 'lead' ou 'prospecting' ficava fora do funil
 * e do valor do pipeline — oportunidade nova nao aparecia para o gestor.
 */
export const ETAPAS_DO_FUNIL: { stage: string; statuses: string[] }[] = [
  { stage: 'pending', statuses: ['pending', 'lead', 'prospecting'] },
  { stage: 'qualified', statuses: ['qualified'] },
  { stage: 'proposal', statuses: ['proposal'] },
  { stage: 'negotiation', statuses: ['negotiation'] },
];

/** Contagem e valor por etapa do funil, somando os status de cada etapa. */
export function contagemPorEtapa(pipelineDeals: SaleRecord[]) {
  return ETAPAS_DO_FUNIL.map(({ stage, statuses }) => {
    const daEtapa = pipelineDeals.filter(d => statuses.includes(String(d.status)));
    return {
      stage,
      count: daEtapa.length,
      value: daEtapa.reduce((sum, d) => sum + Number(d.amount), 0),
    };
  });
}

export function computePipelineHealth(pipelineDeals: SaleRecord[], now: Date) {
  const totalPipelineValue = pipelineDeals.reduce((sum, d) => sum + Number(d.amount), 0);
  const atRiskDeals = pipelineDeals.filter(
    d => differenceInDays(now, parseISO(d.created_at)) > 14
  ).length;
  const avgDaysInPipeline =
    pipelineDeals.length > 0
      ? pipelineDeals.reduce(
          (sum, d) => sum + differenceInDays(now, parseISO(d.created_at)),
          0
        ) / pipelineDeals.length
      : 0;

  const dealsByStage = contagemPorEtapa(pipelineDeals);

  return { totalPipelineValue, atRiskDeals, avgDaysInPipeline, dealsByStage };
}

export function computeForecast(
  pipelineDeals: SaleRecord[],
  totalTeamRevenue: number,
  totalTeamGoal: number,
  daysRemaining: number,
  daysPassed: number,
  stageProbabilities: Record<string, number> = STAGE_PROBABILITY_FALLBACK
) {
  const weightedForecast = pipelineDeals.reduce(
    (sum, d) => sum + Number(d.amount) * (stageProbabilities[d.status] ?? 0.1),
    0
  );
  const dailyAvg = daysPassed > 0 ? totalTeamRevenue / daysPassed : 0;
  const projectedRevenue = totalTeamRevenue + dailyAvg * daysRemaining;
  const goalRatio = totalTeamGoal > 0 ? totalTeamRevenue / totalTeamGoal : 0;
  const confidenceLevel = Math.min(100, goalRatio * 100 + 20);

  return { weightedForecast, projectedRevenue, confidenceLevel };
}

export function buildRevenueByMonth(sales: SaleRecord[]) {
  const map: Record<string, number> = {};
  sales.forEach(sale => {
    const month = format(parseISO(sale.created_at), 'MMM/yy');
    map[month] = (map[month] || 0) + Number(sale.amount);
  });
  return Object.entries(map).map(([month, value]) => ({ month, value }));
}

/**
 * Taxa de conversao por mes: vendas ganhas / vendas do mes, em %.
 *
 * Antes o BI do gestor devolvia `rate: 0` fixo para todos os meses
 * (biService.ts, conversionByMonth) — numero inventado no payload. O rotulo
 * do mes e a ordem seguem buildRevenueByMonth, para as duas series casarem.
 */
export function buildConversionByMonth(sales: SaleRecord[]) {
  const porMes: Record<string, { ganhas: number; total: number }> = {};
  sales.forEach(sale => {
    const month = format(parseISO(sale.created_at), 'MMM/yy');
    porMes[month] ??= { ganhas: 0, total: 0 };
    const mes = porMes[month];
    if (!mes) return;
    mes.total += 1;
    if (isWonSaleStatus(sale.status)) mes.ganhas += 1;
  });
  return Object.entries(porMes).map(([month, { ganhas, total }]) => ({
    month,
    rate: total > 0 ? (ganhas / total) * 100 : 0,
  }));
}

export function buildDealsBySource(completedSales: SaleRecord[]) {
  const map: Record<string, { count: number; value: number }> = {};
  completedSales.forEach(sale => {
    const source = sale.source || 'other';
    if (!map[source]) map[source] = { count: 0, value: 0 };
    map[source].count++;
    map[source].value += Number(sale.amount);
  });
  return Object.entries(map).map(([source, data]) => ({ source, ...data }));
}

export function buildABCAnalysis(performance: SalespersonPerformanceData[]) {
  const sorted = [...performance].sort((a, b) => b.revenue - a.revenue);
  const totalRevenue = sorted.reduce((sum, sp) => sum + sp.revenue, 0);

  // Edge case: no revenue at all -> everyone is class C
  if (totalRevenue === 0) {
    return [
      { classification: 'A' as const, count: 0, revenue: 0, percentage: 0 },
      { classification: 'B' as const, count: 0, revenue: 0, percentage: 0 },
      { classification: 'C' as const, count: sorted.length, revenue: 0, percentage: 100 },
    ];
  }

  let cumulative = 0;
  const a: SalespersonPerformanceData[] = [];
  const b: SalespersonPerformanceData[] = [];
  const c: SalespersonPerformanceData[] = [];

  sorted.forEach(sp => {
    cumulative += sp.revenue;
    const pct = (cumulative / totalRevenue) * 100;
    if (pct <= 80) {
      a.push(sp);
    } else if (pct <= 95) {
      b.push(sp);
    } else {
      c.push(sp);
    }
  });

  const aRevenue = a.reduce((s, x) => s + x.revenue, 0);
  const bRevenue = b.reduce((s, x) => s + x.revenue, 0);
  const cRevenue = c.reduce((s, x) => s + x.revenue, 0);

  return [
    {
      classification: 'A' as const,
      count: a.length,
      revenue: aRevenue,
      percentage: totalRevenue > 0 ? Math.round((aRevenue / totalRevenue) * 100) : 0,
    },
    {
      classification: 'B' as const,
      count: b.length,
      revenue: bRevenue,
      percentage: totalRevenue > 0 ? Math.round((bRevenue / totalRevenue) * 100) : 0,
    },
    {
      classification: 'C' as const,
      count: c.length,
      revenue: cRevenue,
      percentage: totalRevenue > 0 ? Math.round((cRevenue / totalRevenue) * 100) : 0,
    },
  ];
}

// --- VENDEDOR HELPERS ---

export function computeRanking(
  rankingData: Array<{ salesperson_id?: string | null; amount: number }>,
  salespersonId: string,
  totalSalespeople: number
): number {
  const salesBySp: Record<string, number> = {};
  rankingData.forEach(sale => {
    if (sale.salesperson_id) {
      salesBySp[sale.salesperson_id] =
        (salesBySp[sale.salesperson_id] || 0) + Number(sale.amount);
    }
  });
  const rankings = Object.entries(salesBySp)
    .sort((a, b) => b[1] - a[1])
    .map(([id], index) => ({ id, rank: index + 1 }));
  return rankings.find(r => r.id === salespersonId)?.rank || totalSalespeople;
}

export function computeDailyRequired(
  goal: number,
  revenue: number,
  daysRemaining: number
) {
  if (goal <= 0 || daysRemaining <= 0) return 0;
  return Math.max(0, (goal - revenue) / daysRemaining);
}

export function computeActivityGoals(
  goals: {
    calls_goal: number;
    emails_goal: number;
    meetings_goal: number;
    linkedin_goal: number;
    whatsapp_goal: number;
  } | null
) {
  if (!goals) return { totalGoalToday: 0 };
  const totalGoalToday =
    goals.calls_goal +
    goals.emails_goal +
    goals.meetings_goal +
    goals.linkedin_goal +
    goals.whatsapp_goal;
  return { totalGoalToday };
}

export function computeActivitiesByType(activities: ActivityRecord[]) {
  const counts: Record<string, number> = {};
  activities.forEach(a => {
    counts[a.activity_type] = (counts[a.activity_type] || 0) + 1;
  });
  return Object.entries(counts).map(([type, count]) => ({ type, count }));
}

export function computeStreak(
  achievementDates: string[],
  now: Date
): { currentStreak: number; bestStreak: number } {
  let currentStreak = 0;
  let bestStreak = 0;
  let tempStreak = 0;

  for (let i = 0; i < 30; i++) {
    const checkDate = format(subDays(now, i), 'yyyy-MM-dd');
    if (achievementDates.includes(checkDate)) {
      if (i === 0 || tempStreak > 0) {
        tempStreak++;
        currentStreak = tempStreak;
      }
    } else {
      bestStreak = Math.max(bestStreak, tempStreak);
      tempStreak = 0;
    }
  }
  bestStreak = Math.max(bestStreak, tempStreak);
  return { currentStreak, bestStreak };
}

export function computePipelineByStage(pipelineDeals: SaleRecord[], now: Date) {
  const pipelineValue = pipelineDeals.reduce((sum, s) => sum + Number(s.amount), 0);
  const dealsByStage = contagemPorEtapa(pipelineDeals);
  const avgDaysInPipeline =
    pipelineDeals.length > 0
      ? pipelineDeals.reduce(
          (sum, d) => sum + differenceInDays(now, parseISO(d.created_at)),
          0
        ) / pipelineDeals.length
      : 0;
  return { pipelineValue, dealsByStage, avgDaysInPipeline };
}

export function buildSalesByDay(sales: SaleRecord[]) {
  const map: Record<string, number> = {};
  sales.forEach(sale => {
    const day = format(parseISO(sale.created_at), 'dd/MM');
    map[day] = (map[day] || 0) + Number(sale.amount);
  });
  return Object.entries(map).map(([day, value]) => ({ day, value }));
}

export function buildSalesByCategory(
  sales: Array<{ category?: string | null; amount: number }>
) {
  const map: Record<string, number> = {};
  sales.forEach(sale => {
    const cat = sale.category || 'other';
    map[cat] = (map[cat] || 0) + Number(sale.amount);
  });
  return Object.entries(map).map(([category, value]) => ({ category, value }));
}
