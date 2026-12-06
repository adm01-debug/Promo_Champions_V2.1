import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { supabase } from '@/integrations/supabase/client';
import type { Database, Json } from '@/integrations/supabase/types';

export type ExpansionType = Database['public']['Enums']['expansion_type'];

export const EXPANSION_TYPES: ExpansionType[] = ['upsell', 'cross_sell', 'expansion'];

export const EXPANSION_TYPE_LABELS: Record<ExpansionType, string> = {
  upsell: 'Upsell',
  cross_sell: 'Venda cruzada',
  expansion: 'Expansão',
};

/**
 * Gatilhos que a edge function `expansion-detector` sabe avaliar
 * (`supabase/functions/expansion-detector/index.ts:37-59`). Qualquer outro
 * valor cai no `default: match = false`, isto é: o playbook nunca dispara.
 */
export const TRIGGER_TYPES = ['tier', 'health_score', 'usage_threshold'] as const;
export type TriggerType = (typeof TRIGGER_TYPES)[number];

export const TRIGGER_LABELS: Record<TriggerType, string> = {
  tier: 'Faixa da conta (tier)',
  health_score: 'Nota de saúde da conta',
  usage_threshold: 'Adoção do produto',
};

export const TRIGGER_HINTS: Record<TriggerType, string> = {
  tier: 'Dispara nas contas cuja faixa estiver na lista.',
  health_score: 'Dispara quando a nota de saúde da conta for maior ou igual ao mínimo.',
  usage_threshold: 'Dispara quando a adoção do produto for maior ou igual ao mínimo.',
};

export interface ExpansionPlaybook {
  id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  trigger_config: NonNullable<Json>;
  recommended_action: string | null;
  expansion_type: ExpansionType;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlaybookInput {
  name: string;
  description: string | null;
  trigger_type: TriggerType;
  trigger_config: NonNullable<Json>;
  recommended_action: string | null;
  expansion_type: ExpansionType;
  is_active: boolean;
}

/** True quando o gatilho salvo não é um dos que o detector avalia. */
export function gatilhoInerte(triggerType: string): boolean {
  return !(TRIGGER_TYPES as readonly string[]).includes(triggerType);
}

/** Descreve a configuração do gatilho em uma linha, para a listagem. */
export function descreverConfig(playbook: ExpansionPlaybook): string {
  const cfg = (playbook.trigger_config ?? {}) as Record<string, unknown>;
  switch (playbook.trigger_type) {
    case 'tier': {
      const tiers = Array.isArray(cfg.tiers) ? (cfg.tiers as unknown[]) : [];
      return tiers.length > 0 ? `Faixas: ${tiers.join(', ')}` : 'Nenhuma faixa escolhida';
    }
    case 'health_score':
      return `Nota de saúde mínima: ${Number(cfg.min_score ?? 70)}`;
    case 'usage_threshold':
      return `Adoção mínima: ${Number(cfg.min_adoption ?? 60)}`;
    default:
      return 'Gatilho desconhecido';
  }
}

export function useExpansionPlaybooks() {
  return useQuery({
    queryKey: ['expansion-playbooks'],
    queryFn: async (): Promise<ExpansionPlaybook[]> => {
      const { data, error } = await supabase
        .from('expansion_playbooks')
        .select(
          'id, name, description, trigger_type, trigger_config, recommended_action, expansion_type, is_active, created_at, updated_at'
        )
        .order('is_active', { ascending: false })
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Faixas (`tier`) que realmente existem nas contas, para montar o gatilho. */
export function useAccountTiers() {
  return useQuery({
    queryKey: ['account-tiers'],
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase.from('accounts').select('tier').limit(1000);
      if (error) throw error;
      const tiers = new Set<string>();
      for (const row of data ?? []) {
        if (row.tier) tiers.add(row.tier);
      }
      return [...tiers].sort();
    },
  });
}

function mensagemDeErro(error: unknown, queda: string): string {
  const bruto = (error as { message?: unknown } | null)?.message;
  const msg = typeof bruto === 'string' ? bruto : '';
  if (msg.includes('row-level security') || msg.includes('permission denied')) {
    return 'Só admin ou gestor pode mexer nos playbooks de expansão.';
  }
  return msg || queda;
}

export function useSavePlaybook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: PlaybookInput }) => {
      if (id) {
        const { error } = await supabase
          .from('expansion_playbooks')
          .update(input)
          .eq('id', id);
        if (error) throw error;
        return { criado: false };
      }
      const { error } = await supabase.from('expansion_playbooks').insert(input);
      if (error) throw error;
      return { criado: true };
    },
    onSuccess: ({ criado }) => {
      toast.success(criado ? 'Playbook criado.' : 'Playbook atualizado.');
      queryClient.invalidateQueries({ queryKey: ['expansion-playbooks'] });
    },
    onError: (error: unknown) => {
      toast.error(mensagemDeErro(error, 'Falha ao salvar o playbook.'));
    },
  });
}

export function useTogglePlaybook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { error } = await supabase
        .from('expansion_playbooks')
        .update({ is_active: isActive })
        .eq('id', id);
      if (error) throw error;
      return isActive;
    },
    onSuccess: isActive => {
      toast.success(isActive ? 'Playbook ativado.' : 'Playbook desativado.');
      queryClient.invalidateQueries({ queryKey: ['expansion-playbooks'] });
    },
    onError: (error: unknown) => {
      toast.error(mensagemDeErro(error, 'Falha ao mudar o estado do playbook.'));
    },
  });
}

export function useDeletePlaybook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('expansion_playbooks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      // As oportunidades já geradas ficam: a FK é ON DELETE SET NULL.
      toast.success('Playbook excluído.');
      queryClient.invalidateQueries({ queryKey: ['expansion-playbooks'] });
    },
    onError: (error: unknown) => {
      toast.error(mensagemDeErro(error, 'Falha ao excluir o playbook.'));
    },
  });
}
