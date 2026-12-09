import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface InsightDeIA {
  id: string;
  sale_id: string | null;
  insight_type: string;
  insight_content: unknown;
  confidence_score: number | null;
  created_at: string;
}

/** Insights de IA do negócio (somente leitura: a tabela não tem política de escrita para usuários). */
export function useAiSalesInsights(saleId: string | null) {
  return useQuery({
    queryKey: ['deal-workspace', 'insights', saleId],
    enabled: !!saleId,
    queryFn: async (): Promise<InsightDeIA[]> => {
      const { data, error } = await supabase
        .from('ai_sales_insights')
        .select('*')
        .eq('sale_id', saleId as string)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as InsightDeIA[];
    },
  });
}
