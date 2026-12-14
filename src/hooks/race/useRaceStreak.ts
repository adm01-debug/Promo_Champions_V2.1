import { useQuery, useQueryClient } from '@tanstack/react-query';
import { WON_SALE_STATUSES } from '@/constants';
import { useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { uniqueChannelTopic } from '@/lib/supabase/realtime';
import { getLocalISODate } from '@/utils/dateHelpers';

interface RaceStreak {
  streakDays: number;
  salesCount: number;
  lastSaleAt: string | null;
  isOnFire: boolean;
  isLegendary: boolean;
}

interface Params {
  salespersonId?: string;
  seasonStart?: string;
  seasonEnd?: string;
}

function toDayKey(iso: string): string {
  return getLocalISODate(new Date(iso));
}

function computeStreak(saleDates: string[]): number {
  if (saleDates.length === 0) return 0;
  const days = new Set(saleDates.map(toDayKey));
  let streak = 0;
  const cursor = new Date();
  // Allow grace: if no sale today, start from yesterday
  let startKey = getLocalISODate(cursor);
  if (!days.has(startKey)) {
    cursor.setDate(cursor.getDate() - 1);
    startKey = getLocalISODate(cursor);
    if (!days.has(startKey)) return 0;
  }
  while (days.has(getLocalISODate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function useRaceStreak({ salespersonId, seasonStart, seasonEnd }: Params) {
  const qc = useQueryClient();
  const enabled = !!salespersonId && !!seasonStart && !!seasonEnd;

  const query = useQuery({
    queryKey: ['race-streak', salespersonId, seasonStart, seasonEnd],
    queryFn: async (): Promise<{ dates: string[] }> => {
      const { data, error } = await supabase
        .from('sales')
        .select('closed_at')
        .eq('salesperson_id', salespersonId!)
        .in('status', [...WON_SALE_STATUSES])
        // Etapa 063: a data que aparece no calendario da corrida e a do
        // fechamento, nao a da criacao do negocio.
        .gte('closed_at', seasonStart!)
        .lte('closed_at', seasonEnd!);
      if (error) throw error;
      return { dates: (data ?? []).map(d => d.closed_at as string) };
    },
    enabled,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!salespersonId) return;
    const ch = supabase
      .channel(uniqueChannelTopic(`race-streak-${salespersonId}`))
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sales',
          filter: `salesperson_id=eq.${salespersonId}`,
        },
        () => {
          qc.invalidateQueries({ queryKey: ['race-streak', salespersonId] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [salespersonId, qc]);

  const streak: RaceStreak = useMemo(() => {
    const dates = query.data?.dates ?? [];
    const streakDays = computeStreak(dates);
    const lastSaleAt = dates.length ? dates.reduce((a, b) => (a > b ? a : b)) : null;
    return {
      streakDays,
      salesCount: dates.length,
      lastSaleAt,
      isOnFire: streakDays >= 3,
      isLegendary: streakDays >= 7,
    };
  }, [query.data]);

  return { ...streak, isLoading: query.isLoading };
}
