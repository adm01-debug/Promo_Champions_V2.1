import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ActionType } from '@/hooks/cadences/useCadenceQueries';
import type { Json } from '@/integrations/supabase/types';

export function useCreateCadence() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { name: string; description?: string }) => {
      const { data, error } = await supabase
        .from('cadences')
        .insert(input)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cadences'] });
      toast.success('Cadência criada com sucesso!');
    },
    onError: error => {
      toast.error('Erro ao criar cadência');
      if (import.meta.env.DEV) {
        console.error(error);
      }
    },
  });
}

export function useUpdateCadence() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      id: string;
      name?: string;
      description?: string;
      is_active?: boolean;
    }) => {
      const { id, ...updates } = input;
      const { data, error } = await supabase
        .from('cadences')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cadences'] });
      toast.success('Cadência atualizada!');
    },
    onError: error => {
      toast.error('Erro ao atualizar cadência');
      if (import.meta.env.DEV) {
        console.error(error);
      }
    },
  });
}

export function useArchiveCadence() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cadenceId, motivo }: { cadenceId: string; motivo?: string }) => {
      // Arquivar e nao excluir: o historico do lead (prospect_cadences, tasks e
      // cadence_versions) depende da cadencia viva — excluir apagava o passado.
      const { data, error } = await supabase.rpc('arquivar_cadencia', {
        _cadence_id: cadenceId,
        _motivo: motivo ?? undefined,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cadences'] });
      queryClient.invalidateQueries({ queryKey: ['cadence-steps'] });
      toast.success('Cadência arquivada. O histórico continua intacto.');
    },
    onError: error => {
      toast.error('Erro ao arquivar cadência');
      if (import.meta.env.DEV) {
        console.error(error);
      }
    },
  });
}

export function useRestoreCadence() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cadenceId: string) => {
      const { data, error } = await supabase.rpc('devolver_cadencia_ao_uso', {
        _cadence_id: cadenceId,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cadences'] });
      queryClient.invalidateQueries({ queryKey: ['cadence-steps'] });
      toast.success('Cadência devolvida ao catálogo.');
    },
    onError: error => {
      toast.error('Erro ao devolver a cadência');
      if (import.meta.env.DEV) {
        console.error(error);
      }
    },
  });
}

export function useCreateCadenceStep() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      cadence_id: string;
      day_number: number;
      action_type: ActionType;
      title: string;
      description?: string;
      template_content?: string;
      step_order: number;
      needs_approval?: boolean;
      task_type?: 'manual' | 'automatic';
      singu_variables?: Json;
      ancora?: 'depois_do_envio' | 'antes_do_vencimento';
      dias_uteis?: number | null;
      horas_uteis?: number | null;
    }) => {
      const { data, error } = await supabase
        .from('cadence_steps')
        .insert(input)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['cadence-steps', variables.cadence_id],
      });
      toast.success('Etapa adicionada!');
    },
    onError: error => {
      toast.error('Erro ao adicionar etapa');
      if (import.meta.env.DEV) {
        console.error(error);
      }
    },
  });
}

export function useUpdateCadenceStep() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      id: string;
      cadence_id: string;
      day_number?: number;
      action_type?: ActionType;
      title?: string;
      description?: string;
      template_content?: string;
      step_order?: number;
      needs_approval?: boolean;
      task_type?: 'manual' | 'automatic';
      singu_variables?: Json;
      ancora?: 'depois_do_envio' | 'antes_do_vencimento';
      dias_uteis?: number | null;
      horas_uteis?: number | null;
    }) => {
      const { id, cadence_id: _cadence_id, ...updates } = input;
      const { data, error } = await supabase
        .from('cadence_steps')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['cadence-steps', variables.cadence_id],
      });
      toast.success('Etapa atualizada!');
    },
    onError: error => {
      toast.error('Erro ao atualizar etapa');
      if (import.meta.env.DEV) {
        console.error(error);
      }
    },
  });
}

/**
 * Tira a etapa da cadência pela RPC de arquivamento.
 *
 * O DELETE direto foi revogado em 20261230120400 (sem GRANT, o clique voltava
 * 42501): passo de cadência não se exclui, arquiva-se, para o histórico das
 * tarefas já geradas continuar de pé.
 */
export function useArchiveCadenceStep() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ stepId, cadenceId }: { stepId: string; cadenceId: string }) => {
      const { error } = await supabase.rpc('arquivar_passo_cadencia', {
        _step_id: stepId,
      });

      if (error) throw error;
      return cadenceId;
    },
    onSuccess: cadenceId => {
      queryClient.invalidateQueries({ queryKey: ['cadence-steps', cadenceId] });
      toast.success('Etapa arquivada!');
    },
    onError: error => {
      toast.error('Erro ao arquivar etapa');
      if (import.meta.env.DEV) {
        console.error(error);
      }
    },
  });
}
