import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Territory {
  id: string;
  territory_name: string;
  current_owner_id: string | null;
  total_deals: number;
  total_revenue: number;
  conquered_at: string | null;
  owner?: { id: string; name: string; avatar_url: string | null } | null;
}

interface TerritoryHistory {
  id: string;
  territory_id: string;
  salesperson_id: string;
  deals_count: number;
  revenue_contribution: number;
  conquered_at: string | null;
  lost_at: string | null;
  salesperson?: { name: string };
}

export interface TerritoryRow {
  id: string;
  name: string;
  current_owner_id: string | null;
  total_deals: number | null;
  total_revenue: number | null;
  conquered_at: string | null;
  salespeople?: { id: string; name: string; avatar_url: string | null } | null;
}

// total_deals e total_revenue sao nullable em public.territories (eram NOT NULL
// na tabela legada): sem o ?? 0 os cartoes renderizariam "null".
export function mapearTerritorio(t: TerritoryRow): Territory {
  return {
    id: t.id,
    territory_name: t.name,
    current_owner_id: t.current_owner_id,
    total_deals: t.total_deals ?? 0,
    total_revenue: t.total_revenue ?? 0,
    conquered_at: t.conquered_at,
    owner: t.salespeople ?? null,
  };
}

// public.territories e a tabela canonica do dominio: e o alvo da FK de
// sales.territory_id e de territory_history.territory_id, e e nela que o
// gatilho de conquista grava. public.sales_territories nao tem escritor nenhum
// desde a carga inicial, por isso a tela mostrava menos de um quinto dos
// territorios e o painel de historico nunca casava (o id do card vinha de uma
// tabela que a FK do historico nao referencia).
export function useTerritories() {
  return useQuery({
    queryKey: ['territories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('territories')
        .select(
          'id, name, current_owner_id, total_deals, total_revenue, conquered_at, salespeople!territories_current_owner_id_fkey(id, name, avatar_url)'
        )
        .order('total_revenue', { ascending: false, nullsFirst: false });

      if (error) throw error;
      return (data || []).map(t => mapearTerritorio(t as TerritoryRow));
    },
  });
}

export function useTerritoryHistory(territoryId?: string) {
  return useQuery({
    queryKey: ['territory-history', territoryId],
    queryFn: async () => {
      if (!territoryId) return [];
      const { data, error } = await supabase
        .from('territory_history')
        .select('*, salespeople!territory_history_salesperson_id_fkey(name)')
        .eq('territory_id', territoryId)
        .order('conquered_at', { ascending: false, nullsFirst: false });

      if (error) throw error;
      /* eslint-disable no-restricted-syntax */
      return (data || []).map(h => ({
        ...h,
        salesperson: (h as unknown as Record<string, unknown>).salespeople || null,
        salespeople: undefined,
      })) as unknown as TerritoryHistory[];
      /* eslint-enable no-restricted-syntax */
    },
    enabled: !!territoryId,
  });
}
