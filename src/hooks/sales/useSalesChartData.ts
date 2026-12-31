import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  subDays,
  subMonths,
  format,
  startOfWeek,
  startOfMonth,
  parseISO,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

type Period = '7d' | '30d' | '90d';

interface ChartPoint {
  name: string;
  value: number;
}

/** Linha de public.bi_vendas_por_periodo (ver 20261220000300_bi_vendas_por_periodo.sql). */
interface VendaAgrupada {
  dia: string;
  semana: string;
  mes: string;
  receita: number | null;
}

export function useSalesChartData(period: Period) {
  return useQuery<ChartPoint[]>({
    queryKey: ['sales-chart', period],
    queryFn: async () => {
      const now = new Date();
      const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
      const startDate = subDays(now, days);

      // O agrupamento vem do banco: antes o gancho baixava a venda ganha uma a
      // uma e somava aqui (etapa 165, achado A-24).
      const { data: agrupado, error } = await supabase.rpc('bi_vendas_por_periodo', {
        p_desde: startDate.toISOString(),
      });

      if (error) throw error;
      if (!agrupado || agrupado.length === 0) return [];

      const rows = agrupado as VendaAgrupada[];
      const grouped = new Map<string, number>();

      if (period === '7d') {
        // Group by day
        for (let i = 6; i >= 0; i--) {
          const key = format(subDays(now, i), 'EEE', { locale: ptBR });
          grouped.set(key, 0);
        }
        rows.forEach(r => {
          const key = format(parseISO(r.dia), 'EEE', { locale: ptBR });
          if (grouped.has(key)) {
            grouped.set(key, (grouped.get(key) || 0) + Number(r.receita ?? 0));
          }
        });
      } else if (period === '30d') {
        // Group by week (last 4 weeks)
        for (let i = 3; i >= 0; i--) {
          grouped.set(`Sem ${4 - i}`, 0);
        }
        const nowWeekStart = startOfWeek(now, { weekStartsOn: 1 });
        rows.forEach(r => {
          const weekStart = parseISO(r.semana);
          const weeksDiff = Math.floor(
            (nowWeekStart.getTime() - weekStart.getTime()) / (7 * 24 * 60 * 60 * 1000)
          );

          if (weeksDiff >= 0 && weeksDiff <= 3) {
            const key = `Sem ${4 - weeksDiff}`;
            grouped.set(key, (grouped.get(key) || 0) + Number(r.receita ?? 0));
          }
        });
      } else {
        // Group by month (last 3 months)
        for (let i = 2; i >= 0; i--) {
          // Recuar pelo calendario, nao em blocos de 30 dias: no dia 31 dois
          // blocos caiam no mesmo mes e a serie perdia um ponto (CI da #1959).
          const d = startOfMonth(subMonths(now, i));
          grouped.set(format(d, 'MMM', { locale: ptBR }), 0);
        }
        rows.forEach(r => {
          const key = format(parseISO(r.mes), 'MMM', { locale: ptBR });
          if (grouped.has(key)) {
            grouped.set(key, (grouped.get(key) || 0) + Number(r.receita ?? 0));
          }
        });
      }

      return Array.from(grouped.entries()).map(([name, value]) => ({ name, value }));
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}
