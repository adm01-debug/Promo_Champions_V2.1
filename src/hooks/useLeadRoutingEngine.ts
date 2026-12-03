import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface RoutingRule {
  id: string;
  name: string;
  strategy: string;
  priority: number;
  is_active: boolean;
  filter_min_value: number | null;
  filter_state: string | null;
  filter_source: string | null;
  filter_role: string | null;
  filter_job_titles: string[] | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadAssignment {
  id: string;
  sale_id: string;
  salesperson_id: string;
  rule_id: string | null;
  strategy_used: string;
  assigned_at: string;
}

export function useRoutingRules() {
  return useQuery({
    queryKey: ['routing-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lead_routing_rules')
        .select('*')
        .order('priority');
      if (error) throw error;
      return data as RoutingRule[];
    },
  });
}

export function useLeadAssignments(limit = 50) {
  return useQuery({
    queryKey: ['lead-assignments', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lead_assignments')
        .select('*')
        .order('assigned_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data as LeadAssignment[];
    },
  });
}

/**
 * Campos que a tela deixa editar.
 *
 * `filter_state` fica de fora de propósito: nenhuma tabela do banco guarda UF
 * do cliente, então `auto_assign_lead` passou a NÃO casar regra com UF
 * preenchida (migration 20261202060000) em vez de ignorar o filtro em silêncio.
 * Deixar o campo na tela criaria regra que nunca roteia nada.
 */
export interface EntradaDeRegra {
  name: string;
  strategy: string;
  priority: number;
  description?: string | null;
  filter_min_value?: number | null;
  filter_source?: string | null;
  filter_role?: string | null;
  filter_job_titles?: string[] | null;
}

/** Só admin/gestor escreve (policy "Admin/manager manage routing rules"). */
const SEM_PERMISSAO =
  'Sem permissão para alterar regras de roteamento: só administrador ou gestor.';

export function useToggleRoutingRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      // `.select('id')` porque a RLS que barra UPDATE devolve erro NULO com
      // zero linha: sem conferir, desligar uma regra sem permissão aparecia
      // como sucesso e a regra continuava valendo.
      const { data, error } = await supabase
        .from('lead_routing_rules')
        .update({ is_active })
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if ((data ?? []).length === 0) throw new Error(SEM_PERMISSAO);
    },
    onSuccess: () => {
      toast.success('Regra atualizada');
      qc.invalidateQueries({ queryKey: ['routing-rules'] });
    },
    onError: (e: Error) => toast.error(`Erro: ${e.message}`),
  });
}

export function useCreateRoutingRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (entrada: EntradaDeRegra) => {
      const { data, error } = await supabase
        .from('lead_routing_rules')
        .insert(entrada)
        .select('id');
      if (error) throw error;
      if ((data ?? []).length === 0) throw new Error(SEM_PERMISSAO);
      return data[0] as { id: string };
    },
    onSuccess: () => {
      toast.success('Regra criada. Leads novos sem vendedor já passam por ela.');
      qc.invalidateQueries({ queryKey: ['routing-rules'] });
    },
    onError: (e: Error) => toast.error(`Erro ao criar regra: ${e.message}`),
  });
}

export function useUpdateRoutingRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...entrada }: EntradaDeRegra & { id: string }) => {
      const { data, error } = await supabase
        .from('lead_routing_rules')
        .update(entrada)
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if ((data ?? []).length === 0) throw new Error(SEM_PERMISSAO);
    },
    onSuccess: () => {
      toast.success('Regra salva');
      qc.invalidateQueries({ queryKey: ['routing-rules'] });
    },
    onError: (e: Error) => toast.error(`Erro ao salvar regra: ${e.message}`),
  });
}

export function useDeleteRoutingRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('lead_routing_rules')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if ((data ?? []).length === 0) throw new Error(SEM_PERMISSAO);
    },
    onSuccess: () => {
      toast.success('Regra removida');
      qc.invalidateQueries({ queryKey: ['routing-rules'] });
    },
    onError: (e: Error) => toast.error(`Erro ao remover regra: ${e.message}`),
  });
}
