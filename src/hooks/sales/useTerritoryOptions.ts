import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface TerritoryOption {
  id: string;
  name: string;
}

// public.territories e a tabela canonica do dominio: e para ela que
// sales.territory_id aponta (FK sales_territory_id_fkey) e e por esse vinculo
// que os gatilhos de conquista decidem o dono do territorio. Sem o vinculo
// gravado na venda, private.handle_territory_conquest retorna na primeira linha
// e nada acontece.
export function useTerritoryOptions() {
  return useQuery({
    queryKey: ['territory-options'],
    queryFn: async (): Promise<TerritoryOption[]> => {
      const { data, error } = await supabase
        .from('territories')
        .select('id, name')
        .order('name', { ascending: true });

      if (error) throw error;
      return (data ?? []).map(t => ({ id: t.id, name: t.name }));
    },
    staleTime: 5 * 60 * 1000,
  });
}
