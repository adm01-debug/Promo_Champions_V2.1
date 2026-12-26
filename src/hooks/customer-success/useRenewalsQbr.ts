import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, format, parseISO } from 'date-fns';
import { toast } from 'sonner';

import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

export type RenewalStatus = Database['public']['Enums']['renewal_status'];
export type QbrFrequency = Database['public']['Enums']['qbr_frequency'];

export const RENEWAL_STATUSES: RenewalStatus[] = [
  'upcoming',
  'at_risk',
  'renewed',
  'churned',
  'lost',
];

export const QBR_FREQUENCIES: QbrFrequency[] = [
  'monthly',
  'quarterly',
  'biannual',
  'annual',
];

export const QBR_FREQUENCY_LABELS: Record<QbrFrequency, string> = {
  monthly: 'Mensal',
  quarterly: 'Trimestral',
  biannual: 'Semestral',
  annual: 'Anual',
};

/** Mesmos intervalos da função SQL `schedule_next_qbrs`. */
const QBR_INTERVAL_DAYS: Record<QbrFrequency, number> = {
  monthly: 30,
  quarterly: 90,
  biannual: 180,
  annual: 365,
};

/**
 * Próxima QBR a partir da última. A data não é escolhida à mão porque o cron do
 * `qbr-scheduler` chama `schedule_next_qbrs`, que regrava `next_qbr_at` com
 * esta mesma conta em todo agendamento ativo.
 */
export function proximaQbr(ultima: string, frequencia: QbrFrequency): string {
  return format(addDays(parseISO(ultima), QBR_INTERVAL_DAYS[frequencia]), 'yyyy-MM-dd');
}

export interface Renewal {
  id: string;
  account_id: string;
  contract_value: number;
  renewal_date: string;
  notice_period_days: number;
  auto_renew: boolean;
  status: RenewalStatus;
  owner_salesperson_id: string | null;
  notes: string | null;
  accounts: { name: string } | null;
}

export type RenewalInput = Pick<
  Renewal,
  | 'account_id'
  | 'contract_value'
  | 'renewal_date'
  | 'notice_period_days'
  | 'auto_renew'
  | 'status'
  | 'owner_salesperson_id'
  | 'notes'
>;

export interface QbrSchedule {
  id: string;
  account_id: string;
  frequency: QbrFrequency;
  next_qbr_at: string | null;
  last_qbr_at: string | null;
  owner_salesperson_id: string | null;
  auto_generate: boolean;
  is_active: boolean;
  accounts: { name: string } | null;
}

export type QbrInput = Pick<
  QbrSchedule,
  | 'account_id'
  | 'frequency'
  | 'next_qbr_at'
  | 'last_qbr_at'
  | 'owner_salesperson_id'
  | 'auto_generate'
  | 'is_active'
>;

export function useCsAccountOptions() {
  return useQuery({
    queryKey: ['cs-account-options'],
    queryFn: async (): Promise<{ id: string; name: string }[]> => {
      const { data, error } = await supabase
        .from('accounts')
        .select('id, name')
        .order('name')
        .limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useRenewals() {
  return useQuery({
    queryKey: ['cs-renewals', 'cadastro'],
    queryFn: async (): Promise<Renewal[]> => {
      const { data, error } = await supabase
        .from('renewals')
        .select(
          'id, account_id, contract_value, renewal_date, notice_period_days, auto_renew, status, owner_salesperson_id, notes, accounts(name)'
        )
        .order('renewal_date', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Renewal[];
    },
  });
}

export function useQbrSchedules() {
  return useQuery({
    queryKey: ['cs-qbr-schedules'],
    queryFn: async (): Promise<QbrSchedule[]> => {
      const { data, error } = await supabase
        .from('qbr_schedule')
        .select(
          'id, account_id, frequency, next_qbr_at, last_qbr_at, owner_salesperson_id, auto_generate, is_active, accounts(name)'
        )
        .order('is_active', { ascending: false })
        .order('next_qbr_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as QbrSchedule[];
    },
  });
}

/** UPDATE/DELETE barrado pela RLS não devolve erro, só zero linhas. */
function exigirLinha(linhas: unknown[] | null) {
  if (!linhas?.length) {
    throw new Error(
      'Nada foi alterado: o registro não existe mais ou você não tem permissão.'
    );
  }
}

function mensagemDeErro(error: unknown, queda: string): string {
  const bruto = (error as { message?: unknown } | null)?.message;
  const msg = typeof bruto === 'string' ? bruto : '';
  if (msg.includes('row-level security') || msg.includes('permission denied')) {
    return 'Só admin ou gestor pode mexer em renovações e QBRs.';
  }
  return msg || queda;
}

function useMutacaoCs<T>(
  chave: string,
  mutationFn: (variaveis: T) => Promise<string>,
  falha: string
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: mensagem => {
      toast.success(mensagem);
      queryClient.invalidateQueries({ queryKey: [chave] });
      // Indicadores e saúde das contas do CS 360 vêm da edge function.
      queryClient.invalidateQueries({ queryKey: ['customer-success-360'] });
    },
    onError: (error: unknown) => {
      toast.error(mensagemDeErro(error, falha));
    },
  });
}

export function useSaveRenewal() {
  return useMutacaoCs(
    'cs-renewals',
    async ({ id, input }: { id?: string; input: RenewalInput }) => {
      if (id) {
        const { data, error } = await supabase
          .from('renewals')
          .update(input)
          .eq('id', id)
          .select('id');
        if (error) throw error;
        exigirLinha(data);
        return 'Renovação atualizada.';
      }
      const { error } = await supabase.from('renewals').insert(input);
      if (error) throw error;
      return 'Renovação cadastrada.';
    },
    'Falha ao salvar a renovação.'
  );
}

export function useDeleteRenewal() {
  return useMutacaoCs(
    'cs-renewals',
    async (id: string) => {
      const { data, error } = await supabase
        .from('renewals')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw error;
      exigirLinha(data);
      return 'Renovação excluída.';
    },
    'Falha ao excluir a renovação.'
  );
}

export function useSaveQbr() {
  return useMutacaoCs(
    'cs-qbr-schedules',
    async ({ id, input }: { id?: string; input: QbrInput }) => {
      if (id) {
        const { data, error } = await supabase
          .from('qbr_schedule')
          .update(input)
          .eq('id', id)
          .select('id');
        if (error) throw error;
        exigirLinha(data);
        return 'Agenda de QBR atualizada.';
      }
      const { error } = await supabase.from('qbr_schedule').insert(input);
      if (error) throw error;
      return 'Agenda de QBR cadastrada.';
    },
    'Falha ao salvar a agenda de QBR.'
  );
}

export function useDeleteQbr() {
  return useMutacaoCs(
    'cs-qbr-schedules',
    async (id: string) => {
      const { data, error } = await supabase
        .from('qbr_schedule')
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw error;
      exigirLinha(data);
      return 'Agenda de QBR excluída.';
    },
    'Falha ao excluir a agenda de QBR.'
  );
}
