/**
 * Hooks da tela /admin/saude-operacional.
 *
 * Cada hook lê uma tabela/RPC que a RLS libera para o papel. Nada aqui escreve
 * onde a RLS nega: escrita só na allowlist (admin/gestor) e nas funções de
 * manutenção/restauração, que têm a guarda no próprio banco.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { supabase } from '@/integrations/supabase/client';
import {
  REGRAS_CLEANUP_OLD_RECORDS,
  TABELAS_STALE_LOGS,
  dataCorte,
  type TabelaRestauravel,
  type TabelaStaleLog,
} from '@/lib/ops/saudeOperacional';

const STALE = 30_000;

export const CHAVE_SAUDE = ['admin', 'saude-operacional'] as const;

const mensagem = (e: unknown, padrao: string) =>
  e instanceof Error && e.message ? e.message : padrao;

const desdeHoras = (horas: number) =>
  new Date(Date.now() - horas * 3_600_000).toISOString();

// ---------------------------------------------------------------------------
// Cron
// ---------------------------------------------------------------------------

export interface JobCron {
  jobid: number;
  jobname: string;
  schedule: string;
  active: boolean;
}

export function useCronSaude() {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'cron'],
    staleTime: STALE,
    queryFn: async () => {
      const [alertasRes, ultimasRes, cursorRes, jobsRes] = await Promise.all([
        supabase
          .from('cron_failure_alerts')
          .select(
            'id, jobid, jobname, start_time, status, return_message, alerted_at, notified_admin_count'
          )
          .gte('start_time', desdeHoras(24 * 30))
          .order('start_time', { ascending: false })
          .limit(500),
        supabase
          .from('cron_job_last_run')
          .select('jobid, last_start, updated_at')
          .order('last_start', { ascending: false }),
        supabase
          .from('cron_job_last_run_cursor')
          .select('last_runid, updated_at')
          .maybeSingle(),
        supabase.rpc('fn_list_cron_jobs'),
      ]);
      if (alertasRes.error) throw alertasRes.error;

      // Leituras complementares: se falharem, a tela mostra o aviso e segue.
      const avisos: string[] = [];
      if (ultimasRes.error)
        avisos.push(`Última execução por job indisponível: ${ultimasRes.error.message}`);
      if (cursorRes.error)
        avisos.push(`Cursor do monitor indisponível: ${cursorRes.error.message}`);
      if (jobsRes.error)
        avisos.push(`Lista de jobs do pg_cron indisponível: ${jobsRes.error.message}`);

      return {
        alertas: alertasRes.data ?? [],
        ultimasExecucoes: ultimasRes.error ? [] : (ultimasRes.data ?? []),
        cursor: cursorRes.error ? null : cursorRes.data,
        jobs: (jobsRes.error ? [] : (jobsRes.data ?? [])) as JobCron[],
        avisos,
      };
    },
  });
}

// ---------------------------------------------------------------------------
// Transações do banco
// ---------------------------------------------------------------------------

export function useSnapshotsTransacoes(horas: number) {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'transacoes', horas],
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('db_rollback_snapshots')
        .select(
          'captured_at, xact_commit, xact_rollback, deadlocks, temp_files, temp_bytes'
        )
        .gte('captured_at', desdeHoras(horas))
        .order('captured_at', { ascending: true })
        .limit(2000);
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ---------------------------------------------------------------------------
// Webhooks
// ---------------------------------------------------------------------------

export function useWebhooksEntrada(filtros: { outcome: string; horas: number }) {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'webhooks-entrada', filtros],
    staleTime: STALE,
    queryFn: async () => {
      let q = supabase
        .from('webhook_inbound_log')
        .select(
          'id, received_at, source, event, correlation_key, outcome, http_status, request_id, error_message, payload_size'
        )
        .gte('received_at', desdeHoras(filtros.horas))
        .order('received_at', { ascending: false })
        .limit(500);
      if (filtros.outcome !== 'all') q = q.eq('outcome', filtros.outcome);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

/**
 * Entregas de webhook de saída. Fonte: `webhook_deliveries` — a geração que tem
 * produtor (`dispatch-webhook`, `dispatch-webhook-retry`) e leitor. A tabela
 * `webhook_logs`, três meses mais velha, nunca teve escritor e deixava este
 * painel permanentemente vazio (ADR-018).
 *
 * `webhook_deliveries` não tem a coluna `status` de texto: traz `success`
 * (boolean) + `response_status`. O adaptador abaixo devolve `status` e
 * `attempt` para a tela e para `entregaSaidaFalhou`, que são texto livre por
 * contrato.
 */
export function useWebhooksSaida(filtros: { horas: number }) {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'webhooks-saida', filtros],
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('webhook_deliveries')
        .select(
          'id, webhook_id, event_type, success, response_status, error_message, attempts, created_at, webhooks(name, url)'
        )
        .gte('created_at', desdeHoras(filtros.horas))
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []).map(l => ({
        ...l,
        status: l.success ? 'success' : 'failed',
        attempt: l.attempts,
      }));
    },
  });
}

export function useDispatchRate(horas = 1) {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'dispatch-rate', horas],
    staleTime: STALE,
    queryFn: async () => {
      const [disparosRes, limitesRes] = await Promise.all([
        supabase
          .from('webhook_dispatch_rate')
          .select('subscription_id, dispatched_at')
          .gte('dispatched_at', desdeHoras(horas))
          .order('dispatched_at', { ascending: false })
          .limit(5000),
        supabase
          .from('winloss_webhook_subscriptions')
          .select('id, url, rate_limit_per_minute'),
      ]);
      if (disparosRes.error) throw disparosRes.error;
      return {
        disparos: disparosRes.data ?? [],
        limites: limitesRes.error ? [] : (limitesRes.data ?? []),
        limitesIndisponiveis: Boolean(limitesRes.error),
      };
    },
  });
}

export function useReplayAuditoria(horas: number) {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'replay-auditoria', horas],
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('dead_letter_replay_audit')
        .select('id, job_id, performed_by, performed_role, outcome, created_at')
        .gte('created_at', desdeHoras(horas))
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ---------------------------------------------------------------------------
// Migrações e DDL de rollback
// ---------------------------------------------------------------------------

export function useMigracoes() {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'migracoes'],
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('migration_log')
        .select('id, migration_name, executed_at, status, notes')
        .order('executed_at', { ascending: false, nullsFirst: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useRollbackDdl() {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'plan-rollback-ddl'],
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plan_rollback_ddl')
        .select('id, etapa, object_type, object_name, ddl, captured_at')
        .order('etapa', { ascending: true })
        .order('id', { ascending: true })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ---------------------------------------------------------------------------
// Allowlist de jobs internos
// ---------------------------------------------------------------------------

export function useAllowlistJobs() {
  const qc = useQueryClient();
  const chave = [...CHAVE_SAUDE, 'allowlist'];

  const lista = useQuery({
    queryKey: chave,
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('internal_edge_job_allowlist')
        .select('function_name, note, created_at')
        .order('function_name', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const adicionar = useMutation({
    mutationFn: async (v: { function_name: string; note: string | null }) => {
      const { error } = await supabase.from('internal_edge_job_allowlist').insert(v);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Job incluído na allowlist');
      qc.invalidateQueries({ queryKey: chave });
    },
    onError: e => toast.error(mensagem(e, 'Erro ao incluir job na allowlist')),
  });

  const atualizarNota = useMutation({
    mutationFn: async (v: { function_name: string; note: string | null }) => {
      const { error } = await supabase
        .from('internal_edge_job_allowlist')
        .update({ note: v.note })
        .eq('function_name', v.function_name);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Observação atualizada');
      qc.invalidateQueries({ queryKey: chave });
    },
    onError: e => toast.error(mensagem(e, 'Erro ao atualizar observação')),
  });

  const remover = useMutation({
    mutationFn: async (function_name: string) => {
      const { error } = await supabase
        .from('internal_edge_job_allowlist')
        .delete()
        .eq('function_name', function_name);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Job removido da allowlist');
      qc.invalidateQueries({ queryKey: chave });
    },
    onError: e => toast.error(mensagem(e, 'Erro ao remover job da allowlist')),
  });

  return { lista, adicionar, atualizarNota, remover };
}

// ---------------------------------------------------------------------------
// Versões de entidade
// ---------------------------------------------------------------------------

export function useVersoesEntidade(
  consulta: { entityType: string; entityId: string } | null
) {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'versoes', consulta],
    enabled: consulta !== null,
    staleTime: STALE,
    queryFn: async () => {
      if (!consulta) return [];
      const { data, error } = await supabase
        .from('entity_versions')
        .select(
          'id, entity_type, entity_id, version_number, data, changed_by, changed_at, change_summary'
        )
        .eq('entity_type', consulta.entityType)
        .eq('entity_id', consulta.entityId)
        .order('version_number', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export type SituacaoRegistro = 'apagado' | 'ativo' | 'desconhecido';

/**
 * `restore_record` não faz nada (e não avisa) quando o registro não está
 * apagado. Antes de oferecer o botão, confere `deleted_at`. Se a RLS esconde a
 * linha, a situação é "desconhecido" e a tela avisa.
 */
export function useSituacaoRegistro(
  consulta: { tabela: TabelaRestauravel; id: string } | null
) {
  return useQuery({
    queryKey: [...CHAVE_SAUDE, 'situacao-registro', consulta],
    enabled: consulta !== null,
    staleTime: 5_000,
    queryFn: async (): Promise<SituacaoRegistro> => {
      if (!consulta) return 'desconhecido';
      const { data, error } = await supabase
        .from(consulta.tabela)
        .select('id, deleted_at')
        .eq('id', consulta.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return 'desconhecido';
      return data.deleted_at ? 'apagado' : 'ativo';
    },
  });
}

export function useRestaurarRegistro() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { tabela: TabelaRestauravel; id: string }) => {
      const { error } = await supabase.rpc('restore_record', {
        table_name: v.tabela,
        record_id: v.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Registro restaurado');
      qc.invalidateQueries({ queryKey: CHAVE_SAUDE });
      qc.invalidateQueries({ queryKey: ['deleted-records'] });
    },
    onError: e => toast.error(mensagem(e, 'Erro ao restaurar o registro')),
  });
}

// ---------------------------------------------------------------------------
// Manutenção: contagem prévia (dry-run) e execução
// ---------------------------------------------------------------------------

export interface ContagemPrevia {
  tabela: string;
  /** null = não foi possível contar (RLS ou tabela sem a coluna). */
  quantidade: number | null;
}

async function contarAntes(
  tabela: TabelaStaleLog | 'audit_log' | 'user_2fa_log' | 'security_events',
  corte: string
) {
  const { count, error } = await supabase
    .from(tabela)
    .select('id', { count: 'exact', head: true })
    .lt('created_at', corte);
  return error ? null : (count ?? 0);
}

/** Dry-run de `fn_admin_cleanup_stale_logs(_days)`: conta o que seria apagado. */
export function usePrevisaoLimpezaLogs() {
  return useMutation({
    mutationFn: async (dias: number): Promise<ContagemPrevia[]> => {
      const corte = dataCorte(dias);
      return Promise.all(
        TABELAS_STALE_LOGS.map(async tabela => ({
          tabela,
          quantidade: await contarAntes(tabela, corte),
        }))
      );
    },
    onError: e => toast.error(mensagem(e, 'Erro ao calcular a prévia')),
  });
}

export function useLimpezaLogs() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dias: number) => {
      const { data, error } = await supabase.rpc('fn_admin_cleanup_stale_logs', {
        _days: dias,
      });
      if (error) throw error;
      return data ?? [];
    },
    onSuccess: linhas => {
      const total = linhas.reduce((s, l) => s + Number(l.deleted_rows), 0);
      toast.success(`Limpeza concluída: ${total} registro(s) removido(s)`);
      qc.invalidateQueries({ queryKey: CHAVE_SAUDE });
    },
    onError: e => toast.error(mensagem(e, 'Erro ao limpar logs antigos')),
  });
}

/** Dry-run de `cleanup_old_records()`: janelas fixas lidas no corpo da função. */
export function usePrevisaoLimpezaRegistros() {
  return useMutation({
    mutationFn: async (): Promise<ContagemPrevia[]> =>
      Promise.all(
        REGRAS_CLEANUP_OLD_RECORDS.map(async r => ({
          tabela: `${r.tabela} (> ${r.dias} dias)`,
          quantidade: await contarAntes(r.tabela, dataCorte(r.dias)),
        }))
      ),
    onError: e => toast.error(mensagem(e, 'Erro ao calcular a prévia')),
  });
}

export function useLimpezaRegistros() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (previstos: number | null) => {
      const { data, error } = await supabase.rpc('cleanup_old_records');
      if (error) throw error;
      return { removidos: data ?? 0, previstos };
    },
    onSuccess: ({ removidos, previstos }) => {
      if (removidos === 0 && previstos !== null && previstos > 0) {
        // A função é SECURITY INVOKER: se a RLS não dá DELETE ao papel, devolve 0 sem erro.
        toast.warning(
          `A função devolveu 0, mas a prévia contou ${previstos}. Nada foi removido (provável bloqueio de RLS no DELETE).`
        );
      } else {
        toast.success(`Limpeza concluída: ${removidos} registro(s) removido(s)`);
      }
      qc.invalidateQueries({ queryKey: CHAVE_SAUDE });
    },
    onError: e => toast.error(mensagem(e, 'Erro ao executar a limpeza')),
  });
}

/** Dry-run de `archive_old_activities(p_days_old)`: atividades ativas mais antigas que o corte. */
export function usePrevisaoArquivarAtividades() {
  return useMutation({
    mutationFn: async (dias: number): Promise<number> => {
      const { count, error } = await supabase
        .from('activities')
        .select('id', { count: 'exact', head: true })
        .is('deleted_at', null)
        .lt('created_at', dataCorte(dias));
      if (error) throw error;
      return count ?? 0;
    },
    onError: e => toast.error(mensagem(e, 'Erro ao calcular a prévia')),
  });
}

export function useArquivarAtividades() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dias: number) => {
      const { data, error } = await supabase.rpc('archive_old_activities', {
        p_days_old: dias,
      });
      if (error) throw error;
      return data ?? 0;
    },
    onSuccess: arquivadas => {
      toast.success(
        `${arquivadas} atividade(s) arquivada(s) (reversível pela lista de apagados)`
      );
      qc.invalidateQueries({ queryKey: CHAVE_SAUDE });
      qc.invalidateQueries({ queryKey: ['deleted-records'] });
    },
    onError: e => toast.error(mensagem(e, 'Erro ao arquivar atividades')),
  });
}
