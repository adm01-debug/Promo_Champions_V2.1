import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CACHE_TIMES } from '@/constants';

export interface NegocioResumo {
  id: string;
  client_name: string;
  product_name: string;
  amount: number;
  status: string;
  forecast_category: string | null;
  salesperson_id: string | null;
  client_id: string | null;
  updated_at: string;
}

const COLUNAS =
  'id, client_name, product_name, amount, status, forecast_category, salesperson_id, client_id, updated_at';

/** Negócios que o usuário enxerga (RLS), mais recentes primeiro — alimenta o seletor do workspace. */
export function useNegociosParaSelecao() {
  return useQuery({
    queryKey: ['deal-workspace', 'negocios'],
    staleTime: CACHE_TIMES.STALE_TIME,
    queryFn: async (): Promise<NegocioResumo[]> => {
      const { data, error } = await supabase
        .from('sales')
        .select(COLUNAS)
        .is('deleted_at', null)
        .order('updated_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as NegocioResumo[];
    },
  });
}

export function useNegocio(saleId: string | null) {
  return useQuery({
    queryKey: ['deal-workspace', 'negocio', saleId],
    enabled: !!saleId,
    staleTime: 30_000,
    queryFn: async (): Promise<NegocioResumo | null> => {
      const { data, error } = await supabase
        .from('sales')
        .select(COLUNAS)
        .eq('id', saleId as string)
        .maybeSingle();
      if (error) throw error;
      return (data as NegocioResumo | null) ?? null;
    },
  });
}
