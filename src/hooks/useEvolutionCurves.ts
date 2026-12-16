import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useMemo } from 'react';
import { WON_SALE_STATUSES } from '@/constants';
import { getLocalISODate } from '@/utils/dateHelpers';

// Pontos indexados pelo id do vendedor (nomes podem se repetir); o nome é só rótulo.
interface EvolutionPoint {
  date: string;
  [salespersonId: string]: number | string;
}

export function useEvolutionCurves(periodDays: number = 30, selectedIds: string[] = []) {
  const startDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - periodDays);
    return getLocalISODate(d);
  }, [periodDays]);

  const { data: salespeople, isError: salespeopleError } = useQuery({
    queryKey: ['evolution-salespeople'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('salespeople')
        .select('id, name')
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
  });

  const {
    data: sales,
    isLoading,
    isError: salesError,
  } = useQuery({
    queryKey: ['evolution-sales', startDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales')
        .select('salesperson_id, amount, status, created_at')
        .gte('created_at', startDate)
        .in('status', [...WON_SALE_STATUSES]);
      if (error) throw error;
      return data || [];
    },
  });

  const chartData = useMemo((): EvolutionPoint[] => {
    if (!salespeople || !sales) return [];

    const filteredPeople =
      selectedIds.length > 0
        ? salespeople.filter(sp => selectedIds.includes(sp.id))
        : salespeople;

    // Group sales by day and salesperson
    const days = new Map<string, Record<string, number>>();

    // Gera todos os dias do período no fuso do negócio, o mesmo de
    // getLocalISODate. Parte do meio-dia de Brasília e compara pela data: assim
    // o dia atual não some em computador configurado em outro fuso.
    const hoje = getLocalISODate();
    const start = new Date(`${startDate}T12:00:00-03:00`);
    for (let d = start; getLocalISODate(d) <= hoje; d.setDate(d.getDate() + 1)) {
      const key = getLocalISODate(d);
      const entry: Record<string, number> = {};
      filteredPeople.forEach(sp => {
        entry[sp.id] = 0;
      });
      days.set(key, entry);
    }

    // Accumulate revenue
    sales.forEach(sale => {
      if (!sale.salesperson_id) return;
      const sp = filteredPeople.find(s => s.id === sale.salesperson_id);
      if (!sp) return;
      const day = getLocalISODate(new Date(sale.created_at));
      const entry = days.get(day);
      if (entry) {
        entry[sp.id] = (entry[sp.id] || 0) + (sale.amount || 0);
      }
    });

    // Convert to cumulative
    const cumulative: Record<string, number> = {};
    filteredPeople.forEach(sp => {
      cumulative[sp.id] = 0;
    });

    return Array.from(days.entries()).map(([date, dailyValues]) => {
      const point: EvolutionPoint = { date };
      filteredPeople.forEach(sp => {
        cumulative[sp.id] += dailyValues[sp.id] || 0;
        point[sp.id] = cumulative[sp.id];
      });
      return point;
    });
  }, [salespeople, sales, selectedIds, startDate]);

  return {
    chartData,
    salespeople: salespeople || [],
    isLoading,
    isError: salespeopleError || salesError,
  };
}
