/**
 * Cadastro de orçamento por origem de lead (`lead_source_configs`).
 *
 * A tabela já era lida por `useLeadSourceAnalysis` (tela /fonte-leads) e pela função
 * de banco `public.calculate_source_roi`, mas nunca teve produtor: não havia tela de
 * cadastro e a RLS só tinha policy de SELECT. Sem orçamento cadastrado o ROI e o custo
 * por lead de cada origem saem `undefined` (useLeadSourceAnalysis.ts:136-139).
 *
 * Quem escreve é admin/gestor (policies `lead_source_configs_*_admin_gestor`, migration
 * 20270218000000); a leitura é aberta a todo autenticado.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { mensagemDeErro } from '@/lib/mensagemDeErro';
import type { TableRow } from '@/lib/supabase/typed-payloads';
import type { LeadSource } from '@/hooks/useLeadSourceAnalysis';

export type LeadSourceConfigRow = TableRow<'lead_source_configs'>;

export const LEAD_SOURCE_CONFIG_KEYS = {
  todos: ['lead-source-configs'] as const,
};

/**
 * Invalida o cadastro e também a análise de /fonte-leads: é ela que transforma
 * `monthly_budget` em ROI e custo por lead, então orçamento salvo tem de reaparecer
 * como número na mesma tela, sem recarregar.
 */
function useInvalidarConfigs() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: LEAD_SOURCE_CONFIG_KEYS.todos });
    qc.invalidateQueries({ queryKey: ['lead-source-analysis'] });
  };
}

/** Orçamentos cadastrados, em ordem alfabética de origem. */
export function useLeadSourceConfigs() {
  return useQuery({
    queryKey: LEAD_SOURCE_CONFIG_KEYS.todos,
    queryFn: async (): Promise<LeadSourceConfigRow[]> => {
      const { data, error } = await supabase
        .from('lead_source_configs')
        .select('*')
        .order('source_name', { ascending: true })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as LeadSourceConfigRow[];
    },
  });
}

export interface LeadSourceConfigInput {
  /** Ausente = cadastro novo; presente = edição da linha existente. */
  id?: string;
  source_name: LeadSource;
  /** Orçamento mensal em BRL. */
  monthly_budget: number;
  /** Custo-alvo por lead em BRL. */
  target_cpl: number;
  is_active: boolean;
}

export function useSalvarLeadSourceConfig() {
  const invalidar = useInvalidarConfigs();
  return useMutation({
    mutationFn: async ({ id, ...campos }: LeadSourceConfigInput) => {
      const payload = {
        source_name: campos.source_name,
        monthly_budget: campos.monthly_budget,
        target_cpl: campos.target_cpl,
        is_active: campos.is_active,
      };
      const { error } = id
        ? await supabase.from('lead_source_configs').update(payload).eq('id', id)
        : await supabase.from('lead_source_configs').insert(payload);
      if (error) throw error;
    },
    onSuccess: (_dados, variaveis) => {
      invalidar();
      toast.success(
        variaveis.id ? 'Orçamento da origem atualizado' : 'Orçamento da origem cadastrado'
      );
    },
    onError: erro =>
      toast.error(`Não foi possível salvar o orçamento: ${mensagemDeErro(erro)}`),
  });
}

export function useExcluirLeadSourceConfig() {
  const invalidar = useInvalidarConfigs();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('lead_source_configs').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidar();
      toast.success('Orçamento da origem removido');
    },
    onError: erro =>
      toast.error(`Não foi possível remover o orçamento: ${mensagemDeErro(erro)}`),
  });
}
