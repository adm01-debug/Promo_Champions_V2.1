import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ICPData {
  id: string;
  client_id: string;
  bitrix_id: string | null;
  ramo_atividade: string | null;
  grupo_nicho: string | null;
  capital_social: number | null;
  num_colaboradores: number | null;
  is_icp_match: boolean | null;
  icp_score: number | null;
  icp_match_override: boolean | null;
}

interface ICPDataWithClient extends ICPData {
  clients?: {
    name: string;
  } | null;
}

export function useICPData() {
  return useQuery({
    queryKey: ['icp-data'],
    queryFn: async () => {
      const { data, error } = await supabase.from('icp_data').select('*');

      if (error) throw error;
      return data as ICPData[];
    },
    staleTime: 60000,
  });
}

export function useICPDataMap() {
  const { data: icpData, isLoading } = useICPData();

  const icpMap = new Map<string, ICPData>();
  icpData?.forEach(icp => {
    icpMap.set(icp.client_id, icp);
  });

  return { icpMap, isLoading };
}

// Get ICP status by client name (for pipeline deals)
export function useICPByClientName() {
  return useQuery({
    queryKey: ['icp-by-client-name'],
    queryFn: async () => {
      const { data, error } = await supabase.from('icp_data').select(`
          *,
          clients(name)
        `);

      if (error) throw error;

      const nameMap = new Map<string, ICPData>();
      data?.forEach((item: ICPDataWithClient) => {
        if (item.clients?.name) {
          nameMap.set(item.clients.name.toLowerCase(), item);
        }
      });

      return nameMap;
    },
    staleTime: 60000,
  });
}

// Update ICP data
export function useUpdateICPData() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: {
      id: string;
      ramo_atividade?: string | null;
      grupo_nicho?: string | null;
      capital_social?: number | null;
      num_colaboradores?: number | null;
      is_icp_match?: boolean;
      icp_match_override?: boolean | null;
    }) => {
      const { id, ...data } = updates;
      const { error } = await supabase.from('icp_data').update(data).eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['icp-data'] });
      queryClient.invalidateQueries({ queryKey: ['icp-by-client-name'] });
      queryClient.invalidateQueries({ queryKey: ['portfolio-icp-stats'] });
      queryClient.invalidateQueries({ queryKey: ['lead-scoring'] });
      toast.success('Dados ICP atualizados com sucesso');
    },
    onError: error => {
      toast.error('Erro ao atualizar dados ICP');
      if (import.meta.env.DEV) {
        console.error('Error updating ICP data:', error);
      }
    },
  });
}

// Cria a linha de ICP de um cliente que ainda nao tem (a base vem dos clients)
export function useCreateICPData() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      client_id: string;
      ramo_atividade?: string | null;
      grupo_nicho?: string | null;
      capital_social?: number | null;
      num_colaboradores?: number | null;
      icp_match_override?: boolean | null;
    }) => {
      const { error } = await supabase.from('icp_data').insert(data);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['icp-data'] });
      queryClient.invalidateQueries({ queryKey: ['icp-by-client-name'] });
      queryClient.invalidateQueries({ queryKey: ['portfolio-icp-stats'] });
      queryClient.invalidateQueries({ queryKey: ['lead-scoring'] });
      toast.success('Cliente incluido no ICP');
    },
    onError: error => {
      toast.error('Erro ao incluir cliente no ICP');
      if (import.meta.env.DEV) {
        console.error('Error creating ICP data:', error);
      }
    },
  });
}

// Recria as linhas ausentes de icp_data para os clientes ativos (RPC do banco)
export function useSincronizarICP() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('fn_icp_sincronizar_faltantes');

      if (error) throw error;
      return (data ?? 0) as number;
    },
    onSuccess: total => {
      queryClient.invalidateQueries({ queryKey: ['icp-data'] });
      queryClient.invalidateQueries({ queryKey: ['icp-by-client-name'] });
      queryClient.invalidateQueries({ queryKey: ['portfolio-icp-stats'] });
      queryClient.invalidateQueries({ queryKey: ['lead-scoring'] });
      toast.success(`${total} cliente(s) incluido(s) no ICP`);
    },
    onError: error => {
      toast.error('Erro ao sincronizar a base de ICP');
      if (import.meta.env.DEV) {
        console.error('Error syncing ICP data:', error);
      }
    },
  });
}
