import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/supabase/fetchAllRows';
import { uniqueChannelTopic } from '@/lib/supabase/realtime';
import { useEffect } from 'react';
import {
  startOfWeek,
  endOfWeek,
  subWeeks,
  startOfMonth,
  endOfMonth,
  subMonths,
  startOfQuarter,
  endOfQuarter,
  subQuarters,
  startOfYear,
  endOfYear,
  subYears,
  format,
  parseISO,
  differenceInDays,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { isWonSaleStatus } from '@/constants';
import { toBusinessDate } from '@/lib/date';

export type KPIPeriod = 'week' | 'current_month' | 'last_month' | 'quarter' | 'year';

interface KPIData {
  totalRevenue: number;
  totalSales: number;
  newClients: number;
  conversionRate: number;
  avgTicket: number;
  meetingsScheduled?: number;
  qualifiedLeads?: number;
  firstSaleRevenue?: number;
  recurringRevenue?: number;
  daily?: { name: string; revenue: number; sales: number }[];
  channels?: { label: string; pct: number }[];
}

export interface KPIPeriodResult {
  current: KPIData;
  previous: KPIData;
  changes: {
    revenue: number;
    sales: number;
    clients: number;
    conversion: number;
    avgTicket: number;
    meetings?: number;
    qualified?: number;
    firstSaleRevenue?: number;
    recurringRevenue?: number;
  };
}

const getRanges = (period: KPIPeriod) => {
  const now = new Date();
  switch (period) {
    case 'week':
      return {
        curStart: startOfWeek(now, { locale: ptBR }),
        curEnd: endOfWeek(now, { locale: ptBR }),
        prevStart: startOfWeek(subWeeks(now, 1), { locale: ptBR }),
        prevEnd: endOfWeek(subWeeks(now, 1), { locale: ptBR }),
      };
    case 'current_month':
      return {
        curStart: startOfMonth(now),
        curEnd: endOfMonth(now),
        prevStart: startOfMonth(subMonths(now, 1)),
        prevEnd: endOfMonth(subMonths(now, 1)),
      };
    case 'last_month': {
      const last = subMonths(now, 1);
      return {
        curStart: startOfMonth(last),
        curEnd: endOfMonth(last),
        prevStart: startOfMonth(subMonths(now, 2)),
        prevEnd: endOfMonth(subMonths(now, 2)),
      };
    }
    case 'quarter':
      return {
        curStart: startOfQuarter(now),
        curEnd: endOfQuarter(now),
        prevStart: startOfQuarter(subQuarters(now, 1)),
        prevEnd: endOfQuarter(subQuarters(now, 1)),
      };
    case 'year':
      return {
        curStart: startOfYear(now),
        curEnd: endOfYear(now),
        prevStart: startOfYear(subYears(now, 1)),
        prevEnd: endOfYear(subYears(now, 1)),
      };
  }
};

const change = (cur: number, prev: number): number => {
  if (prev === 0) return cur > 0 ? 100 : 0;
  return Number((((cur - prev) / prev) * 100).toFixed(1));
};

const fetchData = async (
  curStart: Date,
  curEnd: Date,
  prevStart: Date,
  prevEnd: Date,
  salespersonId?: string | null,
  role?: string | null
): Promise<KPIPeriodResult> => {
  const sCur = format(curStart, 'yyyy-MM-dd');
  const eCur = format(curEnd, 'yyyy-MM-dd');
  const sPrev = format(prevStart, 'yyyy-MM-dd');
  const ePrev = format(prevEnd, 'yyyy-MM-dd');

  const allStart = sPrev < sCur ? sPrev : sCur;
  const allEnd = ePrev > eCur ? ePrev + 'T23:59:59.999Z' : eCur + 'T23:59:59.999Z';

  let salesQuery = supabase
    .from('sales')
    .select(
      'amount, status, created_at, salesperson_id, sdr_id, closer_id, is_first_sale, client_name, source'
    )
    .gte('created_at', allStart)
    .lte('created_at', allEnd);

  if (salespersonId) {
    if (role === 'sdr') {
      salesQuery = salesQuery.eq('sdr_id', salespersonId);
    } else if (role === 'closer') {
      salesQuery = salesQuery.eq('closer_id', salespersonId);
    } else {
      salesQuery = salesQuery.eq('salesperson_id', salespersonId);
    }
  }

  // tasks passa do teto de 1000 so na janela de 2 meses (medido 31/12/2026:
  // 4.760 linhas), e o corte e silencioso. Le pagina por pagina.
  const tasksQuery = fetchAllRows<{
    id: string;
    task_type: string;
    created_at: string;
    salesperson_id: string | null;
  }>(
    (from, to) =>
      supabase
        .from('tasks')
        .select('id, task_type, created_at, salesperson_id')
        .gte('created_at', allStart)
        .lte('created_at', allEnd)
        .range(from, to),
    { label: 'useDashboardKPIsPeriod/tasks' },
  );

  const metricsQuery = supabase
    .from('daily_metrics')
    .select('new_clients, conversion_rate, date')
    .gte('date', allStart)
    .lte('date', toBusinessDate(allEnd));

  const [salesRes, allTasks, metricsRes] = await Promise.all([
    salesQuery,
    tasksQuery,
    metricsQuery,
  ]);

  if (salesRes.error) throw salesRes.error;
  if (metricsRes.error) throw metricsRes.error;

  const allSales = salesRes.data ?? [];
  const allMetrics = metricsRes.data ?? [];

  const processPeriod = (start: Date, end: Date): KPIData => {
    const sStr = format(start, 'yyyy-MM-dd');
    const eStr = format(end, 'yyyy-MM-dd') + 'T23:59:59.999Z';
    const eMetricStr = format(end, 'yyyy-MM-dd');

    const periodSales = allSales.filter(
      s => s.created_at >= sStr && s.created_at <= eStr
    );
    const periodMetrics = allMetrics.filter(m => m.date >= sStr && m.date <= eMetricStr);
    const periodTasks = allTasks.filter(
      t => t.created_at >= sStr && t.created_at <= eStr
    );

    const completed = periodSales.filter(s => isWonSaleStatus(s.status));
    const totalRevenue = completed.reduce((sum, s) => sum + Number(s.amount), 0);
    const firstSaleRevenue = completed
      .filter(s => s.is_first_sale)
      .reduce((sum, s) => sum + Number(s.amount), 0);

    const recurringRevenue = totalRevenue - firstSaleRevenue;
    const totalSales = completed.length;

    // Robust client count: try daily_metrics first, fallback to completed sales in period
    let newClients = periodMetrics.reduce((sum, m) => sum + (m.new_clients || 0), 0);
    if (newClients === 0 && role !== 'sdr') {
      // Fallback: unique client_name from completed sales (if client_name exists)
      // Since 'sales' table has client_name, we can use it as a proxy
      const uniqueClients = new Set(
        completed.map(s => (s as { client_name?: string }).client_name).filter(Boolean)
      );
      newClients = uniqueClients.size;
    }

    if (role === 'sdr') {
      newClients = periodSales.length; // For SDR, "new clients" are new leads/sales entries
    }

    let conversionRate = 0;
    if (salespersonId) {
      if (role === 'sdr') {
        const qualifiedCount = periodSales.filter(
          s =>
            isWonSaleStatus(s.status) ||
            ['qualified', 'proposal', 'negotiation'].includes(s.status)
        ).length;
        conversionRate =
          periodSales.length > 0 ? (qualifiedCount / periodSales.length) * 100 : 0;
      } else {
        conversionRate =
          periodSales.length > 0 ? (completed.length / periodSales.length) * 100 : 0;
      }
    } else {
      // Global conversion rate: fallback to calculated from sales if metrics empty
      if (periodMetrics.length > 0) {
        conversionRate =
          periodMetrics.reduce((sum, m) => sum + Number(m.conversion_rate), 0) /
          periodMetrics.length;
      } else {
        conversionRate =
          periodSales.length > 0 ? (completed.length / periodSales.length) * 100 : 0;
      }
    }

    const avgTicket = totalSales > 0 ? totalRevenue / totalSales : 0;

    const meetingsScheduled = periodTasks.filter(
      t =>
        t.task_type === 'meeting' &&
        (salespersonId ? t.salesperson_id === salespersonId : true)
    ).length;

    const qualifiedLeads = periodSales.filter(
      s =>
        isWonSaleStatus(s.status) ||
        ['qualified', 'proposal', 'negotiation'].includes(s.status)
    ).length;

    const groupByMonth = differenceInDays(end, start) > 62;
    const dayMap = new Map<string, { name: string; revenue: number; sales: number }>();
    completed.forEach(s => {
      const d = parseISO(s.created_at);
      const key = groupByMonth ? format(d, 'yyyy-MM') : format(d, 'yyyy-MM-dd');
      const name = groupByMonth
        ? format(d, 'MMM/yy', { locale: ptBR })
        : format(d, 'dd/MM');
      const entry = dayMap.get(key) ?? { name, revenue: 0, sales: 0 };
      entry.revenue += Number(s.amount);
      entry.sales += 1;
      dayMap.set(key, entry);
    });
    const daily = [...dayMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);

    const channelTotals = new Map<string, number>();
    completed.forEach(s => {
      const src = ((s as { source?: string | null }).source || 'outros').trim();
      const label = src || 'outros';
      channelTotals.set(label, (channelTotals.get(label) ?? 0) + Number(s.amount));
    });
    const channelTotal = [...channelTotals.values()].reduce((a, b) => a + b, 0);
    const sortedChannels = [...channelTotals.entries()].sort((a, b) => b[1] - a[1]);
    const topChannels = sortedChannels.slice(0, 3);
    const restTotal = sortedChannels.slice(3).reduce((acc, [, v]) => acc + v, 0);
    const channels = topChannels.map(([label, v]) => ({
      label,
      pct: channelTotal > 0 ? Math.round((v / channelTotal) * 100) : 0,
    }));
    if (restTotal > 0) {
      channels.push({
        label: 'Outros',
        pct: channelTotal > 0 ? Math.round((restTotal / channelTotal) * 100) : 0,
      });
    }

    return {
      totalRevenue,
      totalSales,
      newClients,
      conversionRate,
      avgTicket,
      meetingsScheduled,
      qualifiedLeads,
      firstSaleRevenue,
      recurringRevenue,
      daily,
      channels,
    };
  };

  const current = processPeriod(curStart, curEnd);
  const previous = processPeriod(prevStart, prevEnd);

  return {
    current,
    previous,
    changes: {
      revenue: change(current.totalRevenue, previous.totalRevenue),
      sales: change(current.totalSales, previous.totalSales),
      clients: change(current.newClients, previous.newClients),
      conversion: change(current.conversionRate, previous.conversionRate),
      avgTicket: change(current.avgTicket, previous.avgTicket),
      meetings:
        role === 'sdr'
          ? change(current.meetingsScheduled || 0, previous.meetingsScheduled || 0)
          : undefined,
      qualified:
        role === 'sdr'
          ? change(current.qualifiedLeads || 0, previous.qualifiedLeads || 0)
          : undefined,
      firstSaleRevenue: change(
        current.firstSaleRevenue || 0,
        previous.firstSaleRevenue || 0
      ),
      recurringRevenue: change(
        current.recurringRevenue || 0,
        previous.recurringRevenue || 0
      ),
    },
  };
};

export const useDashboardKPIsPeriod = (
  period: KPIPeriod,
  salespersonId?: string | null,
  role?: string | null
) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel(uniqueChannelTopic(`dashboard-kpis-${salespersonId ?? 'all'}`))
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'sales',
          ...(salespersonId ? { filter: `salesperson_id=eq.${salespersonId}` } : {}),
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['dashboard-kpis-period'] });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'sales' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['dashboard-kpis-period'] });
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'sales' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['dashboard-kpis-period'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, salespersonId]);

  return useQuery({
    queryKey: ['dashboard-kpis-period', period, salespersonId ?? 'all', role ?? 'any'],
    queryFn: () => {
      const { curStart, curEnd, prevStart, prevEnd } = getRanges(period);
      return fetchData(curStart, curEnd, prevStart, prevEnd, salespersonId, role);
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const PERIOD_LABELS: Record<KPIPeriod, { label: string; comparison: string }> = {
  week: { label: 'Semana', comparison: 'Semana Anterior' },
  current_month: { label: 'Mês', comparison: 'Mês Anterior' },
  last_month: { label: 'Último Mês', comparison: 'Mês Anterior' },
  quarter: { label: 'Trimestre', comparison: 'Trimestre Anterior' },
  year: { label: 'Ano', comparison: 'Ano Anterior' },
};
