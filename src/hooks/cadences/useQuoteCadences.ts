import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getLocalISODate } from '@/utils/dateHelpers';
import type { PrioridadeFollowUp } from '@/lib/cadenciaHorasUteis';

export interface QuoteCadenceRow {
  id: string;
  quote_id: string;
  cadence_id: string;
  status: string;
  current_step: number;
  next_action_date: string | null;
  started_at: string;
  completed_at: string | null;
  /**
   * RB-043: prioridade que o servidor resolveu na matrícula (alta|media|baixa).
   * Pode vir nula em matrícula antiga; a tela passa por `prioridadeOuPadrao`.
   */
  prioridade: string | null;
  cadence: { name: string; cadence_type: string } | null;
  quote: {
    id: string;
    client_name: string;
    total_value: number;
    status: string;
    sent_at: string | null;
    seller_name: string | null;
    quote_number: string | null;
  } | null;
}

export function useQuoteCadences(quoteId?: string) {
  return useQuery({
    queryKey: ['quote-cadences', quoteId ?? 'all'],
    queryFn: async () => {
      let query = supabase
        .from('prospect_cadences')
        .select(
          `
          id, quote_id, cadence_id, status, current_step, next_action_date, started_at, completed_at, prioridade,
          cadence:cadences(name, cadence_type),
          quote:quotes(id, client_name, total_value, status, sent_at, seller_name, quote_number)
        `
        )
        .not('quote_id', 'is', null)
        .order('started_at', { ascending: false });

      if (quoteId) query = query.eq('quote_id', quoteId);

      const { data, error } = await query;
      if (error) throw error;
      // eslint-disable-next-line no-restricted-syntax
      return (data ?? []) as unknown as QuoteCadenceRow[];
    },
  });
}

export function useQuoteCadenceStats() {
  return useQuery({
    queryKey: ['quote-cadence-stats'],
    queryFn: async () => {
      const today = getLocalISODate();

      const [
        { count: active },
        { count: completedTasksToday },
        { data: convertedRows },
        { count: overdue },
      ] = await Promise.all([
        supabase
          .from('prospect_cadences')
          .select('id', { count: 'exact', head: true })
          .not('quote_id', 'is', null)
          .eq('status', 'active'),
        supabase
          .from('cadence_tasks')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'completed')
          .gte('completed_at', `${today}T00:00:00`)
          .lte('completed_at', `${today}T23:59:59`),
        supabase
          .from('prospect_cadences')
          .select('id, quote:quotes(status)')
          .not('quote_id', 'is', null)
          .in('status', ['completed', 'cancelled']),
        supabase
          .from('prospect_cadences')
          .select('id', { count: 'exact', head: true })
          .not('quote_id', 'is', null)
          .eq('status', 'active')
          .lt('next_action_date', today),
      ]);

      const finished = convertedRows ?? [];
      const won = finished.filter(r => {
        const q = r.quote as { status?: string } | null;
        return q?.status === 'approved';
      }).length;
      const conversionRate =
        finished.length > 0 ? Math.round((won / finished.length) * 100) : 0;

      return {
        activeFollowUps: active ?? 0,
        tasksCompletedToday: completedTasksToday ?? 0,
        conversionRate,
        overdueCount: overdue ?? 0,
      };
    },
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

export function useEnrollQuoteInCadence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      quote_id: string;
      cadence_id: string;
      /** RB-043: escolhe os passos (Alta 4/24/48 h, Média 24/48 h, Baixa 48 h). */
      prioridade?: PrioridadeFollowUp;
    }) => {
      const { data, error } = await supabase.rpc('enroll_quote_in_cadence', {
        _quote_id: input.quote_id,
        _cadence_id: input.cadence_id,
        ...(input.prioridade ? { _prioridade: input.prioridade } : {}),
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quote-cadences'] });
      queryClient.invalidateQueries({ queryKey: ['quote-cadence-stats'] });
      queryClient.invalidateQueries({ queryKey: ['todays-cadence-tasks'] });
      toast.success('Follow-up de orçamento iniciado!');
    },
    onError: (err: Error & { code?: string }) => {
      if (err.code === '23505') {
        toast.error('Este orçamento já está em uma cadência ativa');
      } else {
        toast.error('Erro ao iniciar follow-up');
        console.error(err);
      }
    },
  });
}

/**
 * Cadência que o orçamento vai seguir quando for enviado. `null` volta para a padrão: o banco
 * a aplica no envio e abre a tarefa de revisão. Só vale em rascunho.
 */
export function useEscolherCadenciaDoOrcamento() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { quoteId: string; cadenciaId: string | null }) => {
      const { data, error } = await supabase
        .from('quotes')
        .update({ cadencia_id: input.cadenciaId })
        .eq('id', input.quoteId)
        .eq('status', 'draft')
        .select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('orcamento_fora_do_rascunho');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      toast.success('Cadência do orçamento salva');
    },
    onError: err =>
      toast.error(
        err.message === 'orcamento_fora_do_rascunho'
          ? 'Este orçamento já saiu do rascunho. Troque a cadência em Cadências de orçamentos.'
          : 'Erro ao salvar a cadência do orçamento'
      ),
  });
}
