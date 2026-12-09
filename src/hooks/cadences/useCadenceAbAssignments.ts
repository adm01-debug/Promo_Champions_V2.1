import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface CadenceAbAssignment {
  id: string;
  ab_test_id: string;
  prospect_cadence_id: string;
  variant: 'a' | 'b';
  assigned_at: string;
  prospect_cadences: {
    status: string;
    sale: { client_name: string } | null;
    cadence: { name: string } | null;
  } | null;
}

/** Quem recebeu qual variante num teste A/B de cadência (cadence_ab_assignments; leitura aberta a autenticados). */
export function useCadenceAbAssignments(testId: string | undefined) {
  return useQuery({
    queryKey: ['cadence-ab-assignments', testId],
    enabled: !!testId,
    queryFn: async (): Promise<CadenceAbAssignment[]> => {
      const { data, error } = await supabase
        .from('cadence_ab_assignments')
        .select(
          'id, ab_test_id, prospect_cadence_id, variant, assigned_at, prospect_cadences(status, sale:sales(client_name), cadence:cadences(name))'
        )
        .eq('ab_test_id', testId as string)
        .order('assigned_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []).map(r => ({
        id: r.id,
        ab_test_id: r.ab_test_id,
        prospect_cadence_id: r.prospect_cadence_id,
        variant: r.variant === 'b' ? 'b' : 'a',
        assigned_at: r.assigned_at,
        prospect_cadences: r.prospect_cadences,
      }));
    },
  });
}

export interface CadenceAdvancedSnapshot {
  cadence_id: string;
  click_rate: number | null;
  bookings_count: number | null;
  recorded_at: string | null;
}

/** Mantém só o snapshot mais recente de cada cadência. */
export function ultimoSnapshotPorCadencia(
  rows: readonly CadenceAdvancedSnapshot[]
): Map<string, CadenceAdvancedSnapshot> {
  const mapa = new Map<string, CadenceAdvancedSnapshot>();
  for (const r of rows) {
    const atual = mapa.get(r.cadence_id);
    if (!atual || (r.recorded_at ?? '') > (atual.recorded_at ?? ''))
      mapa.set(r.cadence_id, r);
  }
  return mapa;
}

/** Último snapshot de click_rate/bookings por cadência (cadence_advanced_stats). */
export function useCadenceAdvancedStats() {
  return useQuery({
    queryKey: ['cadence-advanced-stats'],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cadence_advanced_stats')
        .select('cadence_id, click_rate, bookings_count, recorded_at')
        .order('recorded_at', { ascending: false })
        .limit(1000);
      if (error) throw error;
      const rows = (data ?? [])
        .filter((r): r is typeof r & { cadence_id: string } => r.cadence_id !== null)
        .map(r => ({
          cadence_id: r.cadence_id,
          click_rate: r.click_rate == null ? null : Number(r.click_rate),
          bookings_count: r.bookings_count,
          recorded_at: r.recorded_at,
        }));
      return ultimoSnapshotPorCadencia(rows);
    },
  });
}
