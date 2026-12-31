import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { chunkedIn } from '@/lib/supabase/chunkedIn';
import { format } from 'date-fns';

export type ActionType =
  'email' | 'call' | 'linkedin' | 'whatsapp' | 'meeting' | 'task' | 'other';
export type CadenceStatus = 'active' | 'paused' | 'completed' | 'cancelled';
export type CadenceTaskStatus = 'pending' | 'completed' | 'skipped';

export interface Cadence {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  /** 'quote_followup' = follow-up de orçamento; vazio = serve a qualquer uso. */
  cadence_type?: string | null;
  /** Contador de versao: toda edicao da cadencia ou dos passos cria uma versao nova. */
  version?: number;
  origem_id?: string | null;
  stop_on_reply?: boolean;
  stop_on_won?: boolean;
  stop_on_lost?: boolean;
  stop_on_unsubscribe?: boolean;
  allowed_start?: string;
  allowed_end?: string;
  allowed_weekdays?: number[];
  timezone?: string;
  /** Arquivada em vez de excluída: guarda o histórico dos leads. */
  arquivada_em?: string | null;
  arquivada_por?: string | null;
  arquivada_motivo?: string | null;
}

export interface CadenceStep {
  id: string;
  cadence_id: string;
  day_number: number;
  /** RB-043: prazo em horas úteis desde a matrícula (null = passo em dia). */
  offset_hours?: number | null;
  /** RB-043: prioridades do orçamento em que o passo existe (null = todas). */
  prioridades?: string[] | null;
  /** RB-043/RN-05: ao vencer, para a cadência. */
  encerra_cadencia?: boolean;
  action_type: ActionType;
  title: string;
  description: string | null;
  template_content: string | null;
  step_order: number;
  needs_approval: boolean;
  task_type: 'manual' | 'automatic';
  created_at: string;
  /** De onde o passo conta: do envio do orçamento ou do vencimento da proposta. */
  ancora?: 'depois_do_envio' | 'antes_do_vencimento';
  /** Dias úteis de distância da âncora (null = usa day_number). */
  dias_uteis?: number | null;
  /** Horas úteis desde o envio (tem prioridade sobre dias_uteis). */
  horas_uteis?: number | null;
}

export interface ProspectCadence {
  id: string;
  sale_id: string;
  cadence_id: string;
  salesperson_id: string | null;
  status: CadenceStatus;
  funnel_stage: 'new' | 'high_interest' | 'waiting_approval' | 'scheduled';
  started_at: string;
  current_step: number;
  next_action_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  sale?: {
    client_name: string;
    [key: string]: unknown;
  };
  cadence?: {
    name: string;
  } | null;
  client_name?: string;
}

export interface CadenceTask {
  id: string;
  prospect_cadence_id: string;
  cadence_step_id: string;
  scheduled_date: string;
  status: CadenceTaskStatus;
  task_type: 'manual' | 'automatic';
  completed_at: string | null;
  notes: string | null;
  created_at: string;
}

export function useCadences(includeArchived = false) {
  return useQuery({
    queryKey: ['cadences', includeArchived],
    queryFn: async () => {
      let query = supabase
        .from('cadences')
        .select('*')
        .order('created_at', { ascending: false });

      // Arquivada sai da lista por padrao; o historico e as tarefas ficam.
      if (!includeArchived) query = query.is('arquivada_em', null);

      const { data, error } = await query;

      if (error) throw error;
      return data as Cadence[];
    },
  });
}

export function useCadenceSteps(cadenceId: string | undefined) {
  return useQuery({
    queryKey: ['cadence-steps', cadenceId],
    enabled: !!cadenceId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cadence_steps')
        .select('*')
        // Passo arquivado sai da cadência mas fica no banco pelo histórico
        // das tarefas já geradas (20261230120400 revogou o DELETE).
        .is('arquivado_em', null)
        .eq('cadence_id', cadenceId!)
        .order('step_order', { ascending: true });

      if (error) throw error;
      return data as CadenceStep[];
    },
  });
}

export function useProspectCadences(saleId?: string) {
  return useQuery({
    queryKey: ['prospect-cadences', saleId],
    queryFn: async () => {
      let query = supabase
        .from('prospect_cadences')
        .select(
          `
          *,
          sale:sales(client_name),
          cadence:cadences(name)
        `
        )
        .order('created_at', { ascending: false });

      if (saleId) {
        query = query.eq('sale_id', saleId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as ProspectCadence[];
    },
  });
}

export function useActiveCadencesBySaleIds(saleIds: string[]) {
  return useQuery({
    queryKey: ['active-cadences-by-sales', saleIds],
    enabled: saleIds.length > 0,
    queryFn: async () => {
      type Row = {
        sale_id: string | null;
        status: string;
        current_step: number;
        cadence: { name: string } | null;
      };
      const data = await chunkedIn<Row>(
        saleIds,
        chunk =>
          supabase // eslint-disable-line no-restricted-syntax
            .from('prospect_cadences')
            .select(`sale_id, status, current_step, cadence:cadences(name)`)
            .in('sale_id', chunk as string[])
            .in('status', ['active', 'paused']) as unknown as PromiseLike<{
            data: Row[] | null;
            error: { message?: string } | null;
          }>,
        { parallel: true, label: 'active-cadences-by-sales' }
      );

      const cadenceMap: Record<
        string,
        { cadenceName: string; currentStep: number; status: 'active' | 'paused' }
      > = {};
      data?.forEach(pc => {
        if (!pc.sale_id) return;
        const cadenceData = pc.cadence as { name: string } | null;
        cadenceMap[pc.sale_id] = {
          cadenceName: cadenceData?.name || 'Cadência',
          currentStep: pc.current_step,
          status: pc.status as 'active' | 'paused',
        };
      });

      return cadenceMap;
    },
  });
}

export function useTodaysCadenceTasks() {
  return useQuery({
    queryKey: ['todays-cadence-tasks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cadence_tasks')
        .select(
          `
          *,
          cadence_step:cadence_steps(*),
          prospect_cadence:prospect_cadences!inner(
            *,
            sale:sales(*),
            cadence:cadences(*)
          )
        `
        )
        .eq('status', 'pending')
        // Cadência pausada/cancelada/concluída não tem tarefa a fazer. O !inner
        // acima é obrigatório: sem ele o PostgREST só zera o objeto embedado e a
        // tarefa continua na lista. Mesmo critério de claim_pending_cadence_tasks.
        .eq('prospect_cadence.status', 'active')
        .order('priority', { ascending: false });

      if (error) throw error;
      return data;
    },
  });
}

export function useCadenceStats() {
  return useQuery({
    queryKey: ['cadence-stats'],
    queryFn: async () => {
      const today = format(new Date(), 'yyyy-MM-dd');

      // Os tres `.error` eram descartados: falha de RLS ou de rede virava
      // 0 prospect em cadencia, 0 tarefa concluida e 0 auto-pausada, com
      // sucesso aparente na tela de Cadencias.
      const { count: prospectsInCadence, error: erroProspects } = await supabase
        .from('prospect_cadences')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active');
      if (erroProspects) throw erroProspects;

      const { count: tasksCompletedToday, error: erroTarefas } = await supabase
        .from('cadence_tasks')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'completed')
        .gte('completed_at', `${today}T00:00:00`)
        .lte('completed_at', `${today}T23:59:59`);
      if (erroTarefas) throw erroTarefas;

      const { data: autoPaused, error: erroAutoPausadas } = await supabase.rpc(
        'get_auto_paused_count',
        { _days: 7 }
      );
      if (erroAutoPausadas) throw erroAutoPausadas;

      return {
        prospectsInCadence: prospectsInCadence || 0,
        tasksCompletedToday: tasksCompletedToday || 0,
        autoPausedLast7Days: (autoPaused as number) || 0,
      };
    },
    refetchInterval: 60000,
    staleTime: 30000,
  });
}

export interface FunnelRule {
  id: string;
  cadence_id: string | null;
  from_stage: string;
  to_stage: string;
  condition_type: 'email_open' | 'quote_open' | 'price_click' | 'reply' | 'manual';
  condition_value: number;
  time_window_hours: number;
  is_active: boolean;
  notify_push: boolean;
  notify_email: boolean;
  alert_priority: 'low' | 'normal' | 'high' | 'urgent';
}

export function useFunnelRules(cadenceId?: string) {
  return useQuery({
    queryKey: ['funnel-rules', cadenceId],
    queryFn: async () => {
      let query = supabase
        .from('cadence_funnel_rules')
        .select('*')
        .order('created_at', { ascending: true });

      if (cadenceId) {
        query = query.eq('cadence_id', cadenceId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as FunnelRule[];
    },
  });
}
