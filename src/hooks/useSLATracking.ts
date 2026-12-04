import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SLAPolicy {
  id: string;
  stage: string;
  max_hours: number;
  warning_hours: number;
  is_active: boolean;
  description: string | null;
  created_at: string;
  updated_at: string;
}

interface SLAViolation {
  id: string;
  sale_id: string;
  policy_id: string | null;
  stage: string;
  hours_in_stage: number;
  status: string;
  detected_at: string;
  resolved_at: string | null;
}

/**
 * Só admin/gestor escreve em sla_policies e sla_violations (policies
 * "Admin/manager can manage SLA policies" e "Admin/manager manage violations").
 * A RLS filtra linha em vez de devolver erro, então toda escrita confere o
 * retorno de `.select('id')`: sem isso, salvar sem permissão aparecia como
 * sucesso e nada mudava no banco.
 */
export const MENSAGEM_SEM_PERMISSAO_SLA =
  'Sem permissão para alterar o SLA: só administrador ou gestor.';

/** Teto de linhas listadas na aba de violações; a tela avisa quando atinge. */
export const LIMITE_DE_VIOLACOES_LISTADAS = 500;

export function useSLAPolicies() {
  return useQuery({
    queryKey: ['sla-policies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sla_policies')
        .select('*')
        .order('stage');
      if (error) throw error;
      return data as SLAPolicy[];
    },
  });
}

export function useSLAViolations() {
  return useQuery({
    queryKey: ['sla-violations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sla_violations')
        .select('*')
        .is('resolved_at', null)
        .order('detected_at', { ascending: false })
        .limit(LIMITE_DE_VIOLACOES_LISTADAS);
      if (error) throw error;
      return data as SLAViolation[];
    },
  });
}

export function useUpdateSLAPolicy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      id: string;
      max_hours: number;
      warning_hours: number;
      is_active: boolean;
    }) => {
      const { data, error } = await supabase
        .from('sla_policies')
        .update({
          max_hours: params.max_hours,
          warning_hours: params.warning_hours,
          is_active: params.is_active,
        })
        .eq('id', params.id)
        .select('id');
      if (error) throw error;
      if ((data ?? []).length === 0) throw new Error(MENSAGEM_SEM_PERMISSAO_SLA);
    },
    onSuccess: () => {
      toast.success('Política SLA atualizada');
      qc.invalidateQueries({ queryKey: ['sla-policies'] });
    },
    onError: (e: Error) => toast.error(`Erro: ${e.message}`),
  });
}

export interface EntradaDePoliticaSLA {
  stage: string;
  max_hours: number;
  warning_hours: number;
  is_active: boolean;
  description?: string | null;
}

export function useCreateSLAPolicy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (entrada: EntradaDePoliticaSLA) => {
      const { data, error } = await supabase
        .from('sla_policies')
        .insert(entrada)
        .select('id');
      // stage é UNIQUE (sla_policies_stage_key): sem este tratamento o gestor
      // que repete um estágio vê o erro cru do Postgres.
      if (error) {
        if (error.code === '23505' || error.message.includes('sla_policies_stage_key')) {
          throw new Error('Já existe política para esse estágio');
        }
        throw error;
      }
      if ((data ?? []).length === 0) throw new Error(MENSAGEM_SEM_PERMISSAO_SLA);
      return data[0] as { id: string };
    },
    onSuccess: () => {
      toast.success('Política criada. O próximo escaneamento já usa ela.');
      qc.invalidateQueries({ queryKey: ['sla-policies'] });
    },
    onError: (e: Error) => toast.error(`Erro ao criar política: ${e.message}`),
  });
}

export function useDeleteSLAPolicy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('sla_policies')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if ((data ?? []).length === 0) throw new Error(MENSAGEM_SEM_PERMISSAO_SLA);
    },
    onSuccess: () => {
      toast.success('Política removida');
      qc.invalidateQueries({ queryKey: ['sla-policies'] });
    },
    onError: (e: Error) => toast.error(`Erro ao remover política: ${e.message}`),
  });
}

export function useScanSLAViolations() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('check_sla_violations');
      if (error) throw error;
      return data?.[0] as {
        processed: number;
        new_warnings: number;
        new_violations: number;
      };
    },
    onSuccess: r => {
      toast.success(
        `Scan: ${r.processed} deals — ${r.new_warnings} alertas, ${r.new_violations} violações`
      );
      qc.invalidateQueries({ queryKey: ['sla-violations'] });
    },
    onError: (e: Error) => toast.error(`Erro: ${e.message}`),
  });
}

export function useResolveSLAViolation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('sla_violations')
        .update({ resolved_at: new Date().toISOString(), status: 'resolved' })
        .eq('id', id)
        .select('id');
      if (error) throw error;
      if ((data ?? []).length === 0) throw new Error(MENSAGEM_SEM_PERMISSAO_SLA);
    },
    onSuccess: () => {
      toast.success('Violação resolvida');
      qc.invalidateQueries({ queryKey: ['sla-violations'] });
    },
    onError: (e: Error) => toast.error(`Erro: ${e.message}`),
  });
}
