import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_TIMES } from '@/constants';
import { useDemonstracao } from '@/hooks/admin/useDemonstracao';
import { montarSerieMensal, type ResumoMensal } from '@/lib/reports/serieMensalDeVendas';

/**
 * Série mensal consolidada (public.monthly_sales_summary, mantida por trigger
 * em sales). A RLS só libera leitura a admin/manager; para os demais a
 * consulta volta vazia, e a tela esconde o bloco em vez de mostrar "sem dados".
 */
export function useMonthlySalesSummary(ultimosMeses = 12, habilitado = true) {
  const { ligada } = useDemonstracao();
  return useQuery({
    queryKey: ['monthly-sales-summary', ultimosMeses, ligada],
    enabled: habilitado,
    staleTime: CACHE_TIMES.STALE_TIME,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('monthly_sales_summary')
        .select('*')
        .order('month', { ascending: false })
        .limit(ultimosMeses);
      if (error) throw error;
      // O resumo guarda a demonstração à parte: só entra na soma com a chave ligada.
      const linhas: ResumoMensal[] = (data ?? []).map(m => ({
        month: m.month,
        revenue: (m.revenue ?? 0) + (ligada ? m.demo_revenue : 0),
        deals: (m.deals ?? 0) + (ligada ? m.demo_deals : 0),
        won_deals: (m.won_deals ?? 0) + (ligada ? m.demo_won_deals : 0),
        lost_deals: m.lost_deals + (ligada ? m.demo_lost_deals : 0),
        updated_at: m.updated_at,
      }));
      return montarSerieMensal(linhas, ultimosMeses);
    },
  });
}
