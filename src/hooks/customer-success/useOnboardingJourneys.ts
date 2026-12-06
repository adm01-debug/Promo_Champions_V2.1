import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { insertPayload, updatePayload } from '@/lib/supabase/typed-payloads';
import { toast } from 'sonner';

export type OnboardingJourneyStatus =
  'not_started' | 'in_progress' | 'completed' | 'stalled';

/** `onboarding_steps.status` não tem constraint — o front usa estes dois valores. */
export const STEP_DONE = 'completed';
export const STEP_PENDING = 'pending';

/** Roteiro padrão criado junto com a jornada (`template_key = 'standard'`). */
export const DEFAULT_ONBOARDING_STEPS = [
  'Kickoff realizado',
  'Dados de acesso enviados',
  'Treinamento inicial agendado',
  'Configuração concluída',
  'Primeiro uso registrado',
  'Feedback coletado',
];

export interface OnboardingStep {
  id: string;
  title: string;
  description: string | null;
  status: string;
  order_index: number;
  due_date: string | null;
  completed_at: string | null;
  completed: boolean;
}

export interface OnboardingJourney {
  id: string;
  account_id: string;
  account_name: string;
  status: OnboardingJourneyStatus;
  template_key: string;
  started_at: string | null;
  completed_at: string | null;
  steps: OnboardingStep[];
  progress: number;
}

interface JourneyRow {
  id: string;
  account_id: string;
  status: OnboardingJourneyStatus;
  template_key: string;
  current_step: number;
  total_steps: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  accounts: { name: string } | { name: string }[] | null;
  onboarding_steps: Array<{
    id: string;
    title: string;
    description: string | null;
    status: string;
    order_index: number;
    due_date: string | null;
    completed_at: string | null;
  }> | null;
}

function accountName(rel: JourneyRow['accounts']): string {
  if (!rel) return 'Conta removida';
  const first = Array.isArray(rel) ? rel[0] : rel;
  return first?.name ?? 'Conta removida';
}

/** Jornadas de onboarding com suas etapas (RLS limita ao que o usuário vê). */
export function useOnboardingJourneys() {
  return useQuery({
    queryKey: ['onboarding-journeys'],
    queryFn: async (): Promise<OnboardingJourney[]> => {
      const { data, error } = await supabase
        .from('onboarding_journeys')
        .select(
          'id, account_id, status, template_key, current_step, total_steps, started_at, completed_at, created_at, accounts(name), onboarding_steps(id, title, description, status, order_index, due_date, completed_at)'
        )
        .order('created_at', { ascending: false });
      if (error) throw error;

      const rows: JourneyRow[] = (data ?? []) as JourneyRow[];
      return rows.map(row => {
        const steps = [...(row.onboarding_steps ?? [])]
          .sort((a, b) => a.order_index - b.order_index)
          .map(s => ({
            id: s.id,
            title: s.title,
            description: s.description,
            status: s.status,
            order_index: s.order_index,
            due_date: s.due_date,
            completed_at: s.completed_at,
            completed: s.status === STEP_DONE,
          }));
        const done = steps.filter(s => s.completed).length;
        return {
          id: row.id,
          account_id: row.account_id,
          account_name: accountName(row.accounts),
          status: row.status,
          template_key: row.template_key,
          started_at: row.started_at,
          completed_at: row.completed_at,
          steps,
          progress: steps.length > 0 ? Math.round((done / steps.length) * 100) : 0,
        };
      });
    },
  });
}

/**
 * Abre a jornada de uma conta e já cria o roteiro padrão.
 * A policy `cs_oj_modify` exige admin/gestor OU dono da jornada, então o
 * vendedor entra como `owner_salesperson_id`.
 */
export function useStartOnboarding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (accountId: string) => {
      const { data: ownerId, error: rpcError } = await supabase.rpc(
        'get_current_salesperson_id'
      );
      if (rpcError) throw rpcError;

      const { data: journey, error: journeyError } = await supabase
        .from('onboarding_journeys')
        .insert(
          insertPayload('onboarding_journeys', {
            account_id: accountId,
            owner_salesperson_id: ownerId ?? null,
            status: 'in_progress',
            template_key: 'standard',
            current_step: 0,
            total_steps: DEFAULT_ONBOARDING_STEPS.length,
            started_at: new Date().toISOString(),
          })
        )
        .select('id')
        .single();
      if (journeyError) throw journeyError;

      const journeyId = (journey as { id: string }).id;
      const { error: stepsError } = await supabase.from('onboarding_steps').insert(
        DEFAULT_ONBOARDING_STEPS.map((title, i) =>
          insertPayload('onboarding_steps', {
            journey_id: journeyId,
            title,
            order_index: i,
            status: STEP_PENDING,
          })
        )
      );
      if (stepsError) throw stepsError;

      return journeyId;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['onboarding-journeys'] });
      toast.success('Onboarding iniciado');
    },
    onError: (e: Error) => toast.error(`Erro ao iniciar onboarding: ${e.message}`),
  });
}

/**
 * Marca/desmarca uma etapa e mantém `current_step`/`status` da jornada em dia
 * (não há trigger no banco para isso).
 */
export function useToggleOnboardingStep() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      journeyId,
      stepId,
      completed,
    }: {
      journeyId: string;
      stepId: string;
      completed: boolean;
    }) => {
      const { error: stepError } = await supabase
        .from('onboarding_steps')
        .update(
          updatePayload('onboarding_steps', {
            status: completed ? STEP_DONE : STEP_PENDING,
            completed_at: completed ? new Date().toISOString() : null,
          })
        )
        .eq('id', stepId);
      if (stepError) throw stepError;

      const { data: steps, error: listError } = await supabase
        .from('onboarding_steps')
        .select('id, status')
        .eq('journey_id', journeyId);
      if (listError) throw listError;

      const all = steps ?? [];
      const done = all.filter(s => s.status === STEP_DONE).length;
      const status: OnboardingJourneyStatus =
        all.length > 0 && done === all.length
          ? 'completed'
          : done === 0
            ? 'not_started'
            : 'in_progress';

      const { error: journeyError } = await supabase
        .from('onboarding_journeys')
        .update(
          updatePayload('onboarding_journeys', {
            current_step: done,
            total_steps: all.length,
            status,
            completed_at: status === 'completed' ? new Date().toISOString() : null,
          })
        )
        .eq('id', journeyId);
      if (journeyError) throw journeyError;

      return { done, total: all.length, status };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['onboarding-journeys'] });
    },
    onError: (e: Error) => toast.error(`Erro ao atualizar etapa: ${e.message}`),
  });
}
