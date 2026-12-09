import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { PontoDeTelemetria } from '@/components/vendedor/telemetriaHelpers';

/**
 * Telemetria de desempenho do vendedor (salesperson_performance_telemetry).
 * RLS: admin/gestor veem todos; vendedor só a própria série.
 */
export function useSalespersonTelemetry(salespersonId: string | undefined, dias = 60) {
  return useQuery({
    queryKey: ['salesperson-telemetry', salespersonId, dias],
    enabled: !!salespersonId,
    queryFn: async (): Promise<PontoDeTelemetria[]> => {
      const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('salesperson_performance_telemetry')
        .select('id, metric_type, metric_value, captured_at')
        .eq('salesperson_id', salespersonId!)
        .gte('captured_at', desde)
        .order('captured_at', { ascending: true })
        .limit(2000);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}
