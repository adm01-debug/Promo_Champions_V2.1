import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { getLocalISODate } from '@/utils/dateHelpers';
import { fetchAllRows } from '@/lib/supabase/fetchAllRows';

export interface SalespersonActivityData {
  salesperson_id: string;
  salesperson_name: string;
  avatar_url: string | null;
  role: string;
  // Activity volumes
  total_activities: number;
  calls: number;
  emails: number;
  meetings: number;
  linkedin: number;
  whatsapp: number;
  // Outcomes
  connected: number;
  scheduled: number;
  qualified: number;
  no_answer: number;
  not_interested: number;
  // Metrics
  connection_rate: number;
  scheduling_rate: number;
  qualification_rate: number;
  avg_activities_per_day: number;
}

export interface ActivityTrendData {
  date: string;
  calls: number;
  emails: number;
  meetings: number;
  total: number;
}

interface TeamActivitySummary {
  total_activities: number;
  total_calls: number;
  total_emails: number;
  total_meetings: number;
  avg_connection_rate: number;
  avg_scheduling_rate: number;
  top_performer_id: string | null;
  top_performer_name: string | null;
}

export function useSalespersonActivityReport(months: number = 1) {
  return useQuery({
    queryKey: ['salesperson-activity-report', months],
    queryFn: async () => {
      const endDate = endOfMonth(new Date());
      const startDate = startOfMonth(subMonths(new Date(), months - 1));
      const daysInPeriod = Math.ceil(
        (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      // Fetch salespeople
      const { data: salespeople, error: spError } = await supabase
        .from('salespeople')
        .select('id, name, avatar_url, role')
        .eq('is_active', true);

      if (spError) throw spError;

      // Contagens por vendedor/tipo agregadas no banco (etapa 162 / A-24).
      // Antes era `.select('*')` sem limite: `activities` já tem 2.229 linhas,
      // o PostgREST cortava em 1000 e o relatório mostrava menos do que houve.
      const { data: counts, error: actError } = await supabase.rpc(
        'get_salesperson_activity_report',
        {
          p_start: startDate.toISOString(),
          p_end: endDate.toISOString(),
        }
      );

      if (actError) throw actError;

      type ActivityCountRow = {
        salesperson_id: string;
        total_activities: number | string;
        calls: number | string;
        emails: number | string;
        meetings: number | string;
        linkedin: number | string;
        whatsapp: number | string;
        connected: number | string;
        scheduled: number | string;
        qualified: number | string;
        no_answer: number | string;
        not_interested: number | string;
      };

      // count() do Postgres volta como bigint — o supabase-js pode entregar
      // string. Number() em tudo para não somar texto.
      const bySalesperson = new Map<string, ActivityCountRow>(
        ((counts ?? []) as ActivityCountRow[]).map((row) => [
          row.salesperson_id,
          row,
        ])
      );

      const salespersonData: SalespersonActivityData[] = (salespeople || []).map((sp) => {
        const row = bySalesperson.get(sp.id);
        const n = (v: number | string | undefined) => Number(v ?? 0);

        const calls = n(row?.calls);
        const emails = n(row?.emails);
        const meetings = n(row?.meetings);
        const linkedin = n(row?.linkedin);
        const whatsapp = n(row?.whatsapp);

        const connected = n(row?.connected);
        const scheduled = n(row?.scheduled);
        const qualified = n(row?.qualified);
        const no_answer = n(row?.no_answer);
        const not_interested = n(row?.not_interested);

        const total = n(row?.total_activities);
        const attempted = total;

        return {
          salesperson_id: sp.id,
          salesperson_name: sp.name,
          avatar_url: sp.avatar_url,
          role: sp.role,
          total_activities: total,
          calls,
          emails,
          meetings,
          linkedin,
          whatsapp,
          connected,
          scheduled,
          qualified,
          no_answer,
          not_interested,
          connection_rate: attempted > 0 ? (connected / attempted) * 100 : 0,
          scheduling_rate: attempted > 0 ? (scheduled / attempted) * 100 : 0,
          qualification_rate: attempted > 0 ? (qualified / attempted) * 100 : 0,
          avg_activities_per_day: daysInPeriod > 0 ? total / daysInPeriod : 0,
        };
      });

      // Calculate team summary
      const totalActivities = salespersonData.reduce(
        (sum, sp) => sum + sp.total_activities,
        0
      );
      const totalCalls = salespersonData.reduce((sum, sp) => sum + sp.calls, 0);
      const totalEmails = salespersonData.reduce((sum, sp) => sum + sp.emails, 0);
      const totalMeetings = salespersonData.reduce((sum, sp) => sum + sp.meetings, 0);

      const avgConnectionRate =
        salespersonData.length > 0
          ? salespersonData.reduce((sum, sp) => sum + sp.connection_rate, 0) /
            salespersonData.length
          : 0;
      const avgSchedulingRate =
        salespersonData.length > 0
          ? salespersonData.reduce((sum, sp) => sum + sp.scheduling_rate, 0) /
            salespersonData.length
          : 0;

      const topPerformer = salespersonData.sort(
        (a, b) => b.total_activities - a.total_activities
      )[0];

      const teamSummary: TeamActivitySummary = {
        total_activities: totalActivities,
        total_calls: totalCalls,
        total_emails: totalEmails,
        total_meetings: totalMeetings,
        avg_connection_rate: avgConnectionRate,
        avg_scheduling_rate: avgSchedulingRate,
        top_performer_id: topPerformer?.salesperson_id || null,
        top_performer_name: topPerformer?.salesperson_name || null,
      };

      return {
        salespeople: salespersonData.sort(
          (a, b) => b.total_activities - a.total_activities
        ),
        teamSummary,
      };
    },
    refetchInterval: 60000,
  });
}

export function useActivityTrend(salespersonId?: string, days: number = 30) {
  return useQuery({
    queryKey: ['activity-trend', salespersonId, days],
    queryFn: async () => {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      let query = supabase
        .from('activities')
        .select('created_at, activity_type')
        .is('deleted_at', null)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      if (salespersonId) {
        query = query.eq('salesperson_id', salespersonId);
      }

      // `fetchAllRows` em vez de `await query`: 30 dias de todas as equipes
      // passam do teto de 1000 do PostgREST e a linha do tempo encolhia
      // silenciosamente. Aqui a granularidade é o dia, então uma linha por
      // atividade é aceitável — o problema era o corte, não o volume.
      const activities = await fetchAllRows<{
        created_at: string;
        activity_type: string;
      }>((from, to) => query.range(from, to), {
        label: 'useActivityTrend',
      });

      // Group by date
      const dailyData: Record<string, ActivityTrendData> = {};

      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateStr = getLocalISODate(d);
        dailyData[dateStr] = {
          date: dateStr,
          calls: 0,
          emails: 0,
          meetings: 0,
          total: 0,
        };
      }

      (activities || []).forEach(activity => {
        const dateStr = getLocalISODate(new Date(activity.created_at));
        if (dailyData[dateStr]) {
          dailyData[dateStr].total++;
          if (activity.activity_type === 'call') dailyData[dateStr].calls++;
          if (activity.activity_type === 'email') dailyData[dateStr].emails++;
          if (activity.activity_type === 'meeting') dailyData[dateStr].meetings++;
        }
      });

      return Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date));
    },
  });
}
