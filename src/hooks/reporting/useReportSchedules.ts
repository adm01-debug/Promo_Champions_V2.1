import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import {
  calcularProximaExecucao,
  type FormularioDeAgendamento,
  type FormatoDoAgendamento,
  type FrequenciaDoAgendamento,
} from '@/components/reporting/reportSchedulePure';

const KEY = ['report-schedules'] as const;
const KEY_EXEC = ['report-executions'] as const;
const LIMITE_DE_LINHAS = 5000;

export interface AgendamentoDeRelatorio {
  id: string;
  report_id: string;
  frequency: FrequenciaDoAgendamento;
  day_of_week: number | null;
  day_of_month: number | null;
  time_of_day: string;
  recipients: string[];
  format: FormatoDoAgendamento;
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
  created_at: string;
}

export interface ExecucaoDeRelatorio {
  id: string;
  schedule_id: string | null;
  report_id: string;
  executed_at: string;
  status: string;
  rows_count: number | null;
  duration_ms: number | null;
  error_message: string | null;
  recipients_sent: string[] | null;
}

const erroDe = (e: unknown, padrao: string) => (e instanceof Error ? e.message : padrao);

export function useReportSchedules() {
  return useQuery({
    queryKey: KEY,
    staleTime: 60_000,
    queryFn: async (): Promise<AgendamentoDeRelatorio[]> => {
      const { data, error } = await supabase
        .from('report_schedules')
        .select(
          'id, report_id, frequency, day_of_week, day_of_month, time_of_day, recipients, format, is_active, last_run_at, next_run_at, created_at'
        )
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as AgendamentoDeRelatorio[];
    },
  });
}

export function useCriarAgendamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (f: FormularioDeAgendamento) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Não autenticado');
      const proxima = calcularProximaExecucao(f);
      const { error } = await supabase.from('report_schedules').insert({
        report_id: f.report_id,
        frequency: f.frequency,
        day_of_week: f.frequency === 'weekly' ? f.day_of_week : null,
        day_of_month: f.frequency === 'monthly' ? f.day_of_month : null,
        time_of_day: f.time_of_day,
        recipients: f.recipients,
        format: f.format,
        next_run_at: proxima,
        created_by: auth.user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Agendamento criado');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao criar o agendamento')),
  });
}

/** Ativa/pausa. Ao reativar, recalcula next_run_at a partir de agora. */
export function useAlternarAgendamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: AgendamentoDeRelatorio) => {
      const ativar = !a.is_active;
      const { error } = await supabase
        .from('report_schedules')
        .update({
          is_active: ativar,
          next_run_at: ativar ? calcularProximaExecucao(a) : null,
        })
        .eq('id', a.id);
      if (error) throw error;
      return ativar;
    },
    onSuccess: ativou => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success(ativou ? 'Agendamento ativado' : 'Agendamento pausado');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao atualizar o agendamento')),
  });
}

export function useRemoverAgendamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('report_schedules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Agendamento removido');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao remover o agendamento')),
  });
}

export function useExecucoesDeRelatorio(reportId?: string) {
  return useQuery({
    queryKey: [...KEY_EXEC, reportId ?? 'todas'],
    staleTime: 30_000,
    queryFn: async (): Promise<ExecucaoDeRelatorio[]> => {
      let q = supabase
        .from('report_executions')
        .select(
          'id, schedule_id, report_id, executed_at, status, rows_count, duration_ms, error_message, recipients_sent'
        )
        .order('executed_at', { ascending: false })
        .limit(100);
      if (reportId) q = q.eq('report_id', reportId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as ExecucaoDeRelatorio[];
    },
  });
}

/**
 * "Executar agora": roda o relatório com a permissão de quem clicou
 * (report-builder-execute), baixa o arquivo no formato do agendamento,
 * registra a execução em report_executions e avança last_run_at/next_run_at.
 */
export function useExecutarAgendamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      agendamento,
      nome,
    }: {
      agendamento: AgendamentoDeRelatorio;
      nome: string;
    }) => {
      const inicio = performance.now();
      const registrar = async (
        status: 'success' | 'failed',
        extra: { rows_count?: number; error_message?: string }
      ) => {
        const { error } = await supabase.from('report_executions').insert({
          schedule_id: agendamento.id,
          report_id: agendamento.report_id,
          status,
          duration_ms: Math.round(performance.now() - inicio),
          recipients_sent: [],
          ...extra,
        });
        if (error) throw error;
      };

      let linhas: Record<string, unknown>[] = [];
      try {
        const { data, error } = await supabase.functions.invoke(
          'report-builder-execute',
          {
            body: {
              report_id: agendamento.report_id,
              page: 1,
              page_size: LIMITE_DE_LINHAS,
            },
          }
        );
        if (error) throw error;
        const resposta = data as {
          ok?: boolean;
          rows?: Record<string, unknown>[];
          error?: string;
        };
        if (resposta.ok === false)
          throw new Error(resposta.error ?? 'Falha ao executar o relatório');
        linhas = resposta.rows ?? [];

        const arquivo = `${nome.replace(/[^\p{L}\p{N}_-]+/gu, '_')}-${new Date().toISOString().slice(0, 10)}`;
        if (agendamento.format === 'xlsx') {
          const { exportToExcel } = await import('@/lib/excelExporter');
          await exportToExcel(linhas, arquivo, nome.slice(0, 28));
        } else if (agendamento.format === 'pdf') {
          const { exportToPDF } = await import('@/lib/pdfExporter');
          await exportToPDF(linhas, arquivo, nome);
        } else {
          const { exportToCSV } = await import('@/lib/csvExporter');
          await exportToCSV(linhas, arquivo);
        }
      } catch (e) {
        await registrar('failed', {
          error_message: erroDe(e, 'Falha ao executar o relatório'),
        });
        throw e;
      }

      await registrar('success', { rows_count: linhas.length });
      const { error: upErr } = await supabase
        .from('report_schedules')
        .update({
          last_run_at: new Date().toISOString(),
          next_run_at: agendamento.is_active
            ? calcularProximaExecucao(agendamento)
            : null,
        })
        .eq('id', agendamento.id);
      if (upErr) throw upErr;
      return linhas.length;
    },
    onSuccess: n => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: KEY_EXEC });
      toast.success(`Relatório executado: ${n} linhas`);
    },
    onError: e => {
      qc.invalidateQueries({ queryKey: KEY_EXEC });
      toast.error(erroDe(e, 'Erro ao executar o relatório'));
    },
  });
}
