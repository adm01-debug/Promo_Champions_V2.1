import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { getLocalISODate } from '@/utils/dateHelpers';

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

      // Contagem feita no banco (etapa 162): o `select('*')` anterior era cortado
      // em 1000 linhas pelo PostgREST e o relatorio mostrava menos atividade do
      // que houve, sem erro. A RPC devolve uma linha por vendedor x tipo x
      // desfecho, entao a resposta cabe inteira.
      const { data: counts, error: actError } = await supabase.rpc(
        'fn_activity_counts_by_salesperson',
        {
          p_start: startDate.toISOString(),
          p_end: endDate.toISOString(),
        }
      );

      if (actError) throw actError;

      type ActivityCountRow = {
        salesperson_id: string;
        activity_type: string | null;
        outcome: string | null;
        total: number;
      };

      const bySalesperson = new Map<
        string,
        { types: Record<string, number>; outcomes: Record<string, number>; total: number }
      >();

      for (const row of (counts ?? []) as ActivityCountRow[]) {
        let bucket = bySalesperson.get(row.salesperson_id);
        if (!bucket) {
          bucket = { types: {}, outcomes: {}, total: 0 };
          bySalesperson.set(row.salesperson_id, bucket);
        }
        bucket.total += row.total;
        if (row.activity_type) {
          bucket.types[row.activity_type] =
            (bucket.types[row.activity_type] ?? 0) + row.total;
        }
        if (row.outcome) {
          bucket.outcomes[row.outcome] = (bucket.outcomes[row.outcome] ?? 0) + row.total;
        }
      }

      // Calculate per-salesperson data
      const salespersonData: SalespersonActivityData[] = (salespeople || []).map(sp => {
        const bucket = bySalesperson.get(sp.id);
        const types = bucket?.types ?? {};
        const outcomes = bucket?.outcomes ?? {};

        const calls = types['call'] ?? 0;
        const emails = types['email'] ?? 0;
        const meetings = types['meeting'] ?? 0;
        const linkedin = types['linkedin'] ?? 0;
        const whatsapp = types['whatsapp'] ?? 0;

        const connected = outcomes['connected'] ?? 0;
        const scheduled = outcomes['scheduled'] ?? 0;
        const qualified = outcomes['qualified'] ?? 0;
        const no_answer = outcomes['no_answer'] ?? 0;
        const not_interested = outcomes['not_interested'] ?? 0;

        const total = bucket?.total ?? 0;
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

      // Contagem diaria feita no banco (etapa 162). O `select` anterior trazia
      // uma linha por atividade e era cortado em 1000 pelo PostgREST: acima
      // disso o grafico mostrava menos atividade do que houve, sem erro e sem
      // aviso. `bi_atividades_por_dia` devolve no maximo uma linha por dia
      // (30 no padrao), entao a resposta cabe inteira. A funcao agrupa por
      // `(created_at AT TIME ZONE 'America/Sao_Paulo')::date`, o mesmo fuso de
      // negocio que `getLocalISODate` usa para montar o eixo abaixo.
      const { data: rows, error } = await supabase.rpc('bi_atividades_por_dia', {
        p_desde: startDate.toISOString(),
        p_ate: endDate.toISOString(),
        ...(salespersonId ? { p_salesperson_id: salespersonId } : {}),
      });

      if (error) throw error;

      // Eixo com todos os dias do periodo, inclusive os sem atividade.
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

      for (const row of rows ?? []) {
        const bucket = dailyData[row.dia];
        if (!bucket) continue;
        bucket.total = Number(row.total) || 0;
        bucket.calls = Number(row.calls) || 0;
        bucket.emails = Number(row.emails) || 0;
        bucket.meetings = Number(row.meetings) || 0;
      }

      return Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date));
    },
  });
}
