import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_TIMES } from '@/constants';
import { montarSerieMensal, type ResumoMensal } from '@/lib/reports/serieMensalDeVendas';

/**
 * Série mensal consolidada (public.monthly_sales_summary, mantida por trigger
 * em sales). A RLS só libera leitura a admin/manager; para os demais a
 * consulta volta vazia, e a tela esconde o bloco em vez de mostrar "sem dados".
 */
export function useMonthlySalesSummary(ultimosMeses = 12, habilitado = true) {
  return useQuery({
    queryKey: ['monthly-sales-summary', ultimosMeses],
    enabled: habilitado,
    staleTime: CACHE_TIMES.STALE_TIME,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('monthly_sales_summary')
        .select('month, revenue, deals, won_deals, lost_deals, updated_at')
        .order('month', { ascending: false })
        .limit(ultimosMeses);
      if (error) throw error;
      return montarSerieMensal((data ?? []) as ResumoMensal[], ultimosMeses);
    },
  });
}
