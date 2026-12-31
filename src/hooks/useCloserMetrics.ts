import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { isWonSaleStatus, WON_SALE_STATUSES } from '@/constants';
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfQuarter,
  endOfQuarter,
  subWeeks,
  subMonths,
  subQuarters,
  subDays,
} from 'date-fns';
import { captureException } from '@/lib/errorTracking';

export type PeriodFilter = 'week' | 'month' | 'quarter';

interface RoleMetrics {
  totalDeals: number;
  closedDeals: number;
  totalValue: number;
  closedValue: number;
  conversionRate: number;
  avgDealSize: number;
  inNegotiation: number;
  inProposal: number;
}

interface RoleComparison {
  current: RoleMetrics;
  previous: RoleMetrics;
  changes: {
    deals: number;
    value: number;
    conversion: number;
  };
}

/** Linha de public.bi_vendas_por_status (20261220002500, etapa 165). */
interface AgregadoStatus {
  vendedor_id: string | null;
  status: string;
  deals: number;
  valor: number;
}

/** Linha de public.bi_vendas_ganhas_por_cliente (20261220002500, etapa 165). */
interface GanhasPorCliente {
  cliente: string;
  vendedor_id: string | null;
  compras: number;
  valor: number;
}

function getPeriodRange(period: PeriodFilter, offset: number = 0) {
  const now = new Date();

  switch (period) {
    case 'week': {
      const weekRef = offset === 0 ? now : subWeeks(now, offset);
      return {
        start: startOfWeek(weekRef, { weekStartsOn: 1 }),
        end: endOfWeek(weekRef, { weekStartsOn: 1 }),
      };
    }
    case 'month': {
      const monthRef = offset === 0 ? now : subMonths(now, offset);
      return { start: startOfMonth(monthRef), end: endOfMonth(monthRef) };
    }
    case 'quarter': {
      const quarterRef = offset === 0 ? now : subQuarters(now, offset);
      return { start: startOfQuarter(quarterRef), end: endOfQuarter(quarterRef) };
    }
  }
}

export function useCloserMetrics(period: PeriodFilter = 'month') {
  return useQuery({
    queryKey: ['closer-metrics', period],
    queryFn: async (): Promise<RoleComparison> => {
      try {
        const currentRange = getPeriodRange(period, 0);
        const previousRange = getPeriodRange(period, 1);

        // Fetch closers once
        const { data: closersData } = await supabase
          .from('salespeople')
          .select('id')
          .in('role', ['closer', 'hybrid']);

        const closerIds = closersData?.map(c => c.id) || [];
        if (closerIds.length === 0) throw new Error('No closers found');

        // O banco agrega por status (etapa 165, A-24): aqui somamos ~10 linhas.
        const buildAgregadoQuery = (range: { start: Date; end: Date }) =>
          supabase.rpc(
            'bi_vendas_por_status' as never,
            {
              p_salesperson_ids: closerIds,
              p_desde: range.start.toISOString(),
              p_ate: range.end.toISOString(),
            } as never
          );

        const [currentAggRes, prevAggRes] = await Promise.all([
          buildAgregadoQuery(currentRange),
          buildAgregadoQuery(previousRange),
        ]);

        if (currentAggRes.error) throw currentAggRes.error;
        if (prevAggRes.error) throw prevAggRes.error;

        const calculateMetrics = (rows: AgregadoStatus[]): RoleMetrics => {
          const soma = (r: AgregadoStatus[]) =>
            r.reduce((acc, x) => acc + Number(x.deals), 0);
          const somaValor = (r: AgregadoStatus[]) =>
            r.reduce((acc, x) => acc + Number(x.valor), 0);
          const ganhas = rows.filter(r => isWonSaleStatus(r.status));
          const totalDeals = soma(rows);
          const closedDeals = soma(ganhas);
          const totalValue = somaValor(rows);
          const closedValue = somaValor(ganhas);
          const conversionRate = totalDeals > 0 ? (closedDeals / totalDeals) * 100 : 0;
          const avgDealSize = closedDeals > 0 ? closedValue / closedDeals : 0;
          const inNegotiation = Number(
            rows.find(r => r.status === 'negotiation')?.deals ?? 0
          );
          const inProposal = Number(rows.find(r => r.status === 'proposal')?.deals ?? 0);

          return {
            totalDeals,
            closedDeals,
            totalValue,
            closedValue,
            conversionRate,
            avgDealSize,
            inNegotiation,
            inProposal,
          };
        };

        const current = calculateMetrics((currentAggRes.data ?? []) as AgregadoStatus[]);
        const previous = calculateMetrics((prevAggRes.data ?? []) as AgregadoStatus[]);

        const calcChange = (curr: number, prev: number) =>
          prev > 0 ? ((curr - prev) / prev) * 100 : curr > 0 ? 100 : 0;

        return {
          current,
          previous,
          changes: {
            deals: calcChange(current.closedDeals, previous.closedDeals),
            value: calcChange(current.closedValue, previous.closedValue),
            conversion: calcChange(current.conversionRate, previous.conversionRate),
          },
        };
      } catch (error) {
        captureException(error, 'useCloserMetrics');
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCloserPipeline() {
  return useQuery({
    queryKey: ['closer-pipeline'],
    queryFn: async () => {
      try {
        const sixtyDaysAgo = subDays(new Date(), 60);
        const { data: closers } = await supabase
          .from('salespeople')
          .select('id')
          .in('role', ['closer', 'hybrid']);

        const closerIds = closers?.map(c => c.id) || [];

        const { data: agregado, error } = await supabase.rpc(
          'bi_vendas_por_status' as never,
          {
            p_salesperson_ids: closerIds,
            p_desde: sixtyDaysAgo.toISOString(),
            p_statuses: ['proposal', 'negotiation', 'pending', ...WON_SALE_STATUSES],
          } as never
        );

        if (error) throw error;

        const pipeline = {
          proposal: { count: 0, value: 0 },
          negotiation: { count: 0, value: 0 },
          completed: { count: 0, value: 0 },
          pending: { count: 0, value: 0 },
        };

        ((agregado ?? []) as AgregadoStatus[]).forEach(row => {
          // Todo status ganho soma na mesma barra (chave 'completed').
          const status = (
            isWonSaleStatus(row.status) ? 'completed' : row.status
          ) as keyof typeof pipeline;
          if (status in pipeline) {
            pipeline[status].count += Number(row.deals);
            pipeline[status].value += Number(row.valor);
          }
        });

        return [
          { stage: 'Orçamentos Pendentes', ...pipeline.pending, color: '#94a3b8' },
          { stage: 'Proposta', ...pipeline.proposal, color: '#8b5cf6' },
          { stage: 'Negociação', ...pipeline.negotiation, color: '#f59e0b' },
          { stage: 'Fechados', ...pipeline.completed, color: '#22c55e' },
        ];
      } catch (error) {
        captureException(error, 'useCloserPipeline');
        throw error;
      }
    },
    staleTime: 10 * 60 * 1000,
  });
}

export function useTopClosers() {
  return useQuery({
    queryKey: ['top-closers'],
    queryFn: async () => {
      try {
        const monthStart = startOfMonth(new Date());

        const { data: closers, error: closersErr } = await supabase
          .from('salespeople')
          .select('*')
          .in('role', ['closer', 'hybrid'])
          .eq('is_active', true);

        if (closersErr) throw closersErr;

        // Etapa 165: o banco agrega por vendedor. Etapa 063: a data da receita
        // continua sendo closed_at, nao updated_at.
        const { data: ganhas, error: salesErr } = await supabase.rpc(
          'bi_vendas_ganhas_por_cliente' as never,
          {
            p_desde: monthStart.toISOString(),
            p_statuses: [...WON_SALE_STATUSES],
          } as never
        );

        if (salesErr) throw salesErr;

        const stats = new Map<string, { closedDeals: number; closedValue: number }>();
        ((ganhas ?? []) as GanhasPorCliente[]).forEach(row => {
          if (!row.vendedor_id) return;
          const current = stats.get(row.vendedor_id) || {
            closedDeals: 0,
            closedValue: 0,
          };
          current.closedDeals += Number(row.compras);
          current.closedValue += Number(row.valor);
          stats.set(row.vendedor_id, current);
        });

        return (closers || [])
          .map(c => ({
            ...c,
            ...(stats.get(c.id) || { closedDeals: 0, closedValue: 0 }),
          }))
          .sort((a, b) => b.closedValue - a.closedValue)
          .slice(0, 5);
      } catch (error) {
        captureException(error, 'useTopClosers');
        throw error;
      }
    },
    staleTime: 30 * 60 * 1000,
  });
}

export function useRecentClosedDeals() {
  return useQuery({
    queryKey: ['recent-closed-deals'],
    queryFn: async () => {
      try {
        const { data: deals, error } = await supabase
          .from('sales')
          .select('*')
          .in('status', [...WON_SALE_STATUSES])
          // Etapa 063: `updated_at` mudava com qualquer edicao e reordenava
          // a lista de "ultimos fechamentos"; a data do fechamento e closed_at.
          .order('closed_at', { ascending: false })
          .limit(10);

        if (error) throw error;
        return deals || [];
      } catch (error) {
        captureException(error, 'useRecentClosedDeals');
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
  });
}
