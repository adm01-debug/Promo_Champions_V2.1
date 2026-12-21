/**
 * Diagnóstico da plataforma: cinco RPCs de admin que existiam no banco sem
 * nenhum consumidor no front.
 *
 *   fn_list_cron_jobs()                    — jobs agendados no pg_cron
 *   fn_admin_wal_health()                  — tamanho do banco, slots de
 *                                            replicação e transações longas
 *   fn_admin_security_definer_exposure()   — funções SECURITY DEFINER e quem
 *                                            pode executá-las
 *   admin_top_queries(_limit)              — consultas mais caras
 *   fn_admin_csp_violations(_limit,_since) — violações de CSP reportadas pelo
 *                                            navegador em produção
 *
 * Todas são SECURITY DEFINER com GRANT para `authenticated`. As três primeiras
 * filtram por has_role(auth.uid(),'admin') e devolvem vazio para quem não é
 * admin; admin_top_queries e fn_admin_csp_violations levantam 42501
 * 'access denied'.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface CronJob {
  jobid: number;
  jobname: string;
  schedule: string;
  command: string;
  active: boolean;
}

export interface WalHealth {
  db_size: string | null;
  wal_dir_size: string | null;
  active_slots: number | null;
  inactive_slots: number | null;
  max_slot_lag_bytes: string | null;
  long_running_tx_count: number | null;
  oldest_tx_age_seconds: number | null;
}

export interface SecurityDefinerExposure {
  schema_name: string;
  function_name: string;
  args: string | null;
  has_search_path: boolean | null;
  anon_can_execute: boolean | null;
  authenticated_can_execute: boolean | null;
  service_role_can_execute: boolean | null;
}

export interface TopQuery {
  query: string;
  calls: number;
  total_exec_ms: number;
  mean_exec_ms: number;
  max_exec_ms: number;
  rows_returned: number;
  hit_ratio: number;
}

export interface CspViolation {
  id: string;
  page_url: string | null;
  effective_directive: string | null;
  blocked_uri: string | null;
  source_file: string | null;
  occurrences: number | null;
  first_seen_at: string | null;
  last_seen_at: string | null;
  sample: string | null;
}

/** 'access denied' da RPC virou recado para quem não é admin. */
export function mensagemDeErro(error: unknown): string {
  const bruto = (error as { message?: unknown } | null)?.message;
  const msg = typeof bruto === 'string' ? bruto : '';
  if (msg.includes('access denied') || msg.includes('permission denied')) {
    return 'Só admin pode ver o diagnóstico da plataforma.';
  }
  if (msg.includes('pg_stat_statements')) {
    return 'A extensão pg_stat_statements não está ativa neste banco.';
  }
  return msg || 'Falha ao carregar o diagnóstico.';
}

/** Função SECURITY DEFINER exposta a anon, ou sem search_path fixo: risco. */
export function exposicaoArriscada(linha: SecurityDefinerExposure): boolean {
  return linha.anon_can_execute === true || linha.has_search_path === false;
}

export function useCronJobs() {
  return useQuery({
    queryKey: ['admin', 'diagnostics', 'cron-jobs'],
    queryFn: async (): Promise<CronJob[]> => {
      const { data, error } = await supabase.rpc('fn_list_cron_jobs');
      if (error) throw error;
      return (data ?? []) as CronJob[];
    },
    staleTime: 60_000,
  });
}

export function useWalHealth() {
  return useQuery({
    queryKey: ['admin', 'diagnostics', 'wal-health'],
    queryFn: async (): Promise<WalHealth | null> => {
      const { data, error } = await supabase.rpc('fn_admin_wal_health');
      if (error) throw error;
      const linhas = (data ?? []) as WalHealth[];
      return linhas[0] ?? null;
    },
    staleTime: 30_000,
  });
}

export function useSecurityDefinerExposure() {
  return useQuery({
    queryKey: ['admin', 'diagnostics', 'security-definer'],
    queryFn: async (): Promise<SecurityDefinerExposure[]> => {
      const { data, error } = await supabase.rpc('fn_admin_security_definer_exposure');
      if (error) throw error;
      const linhas = (data ?? []) as Array<
        Omit<SecurityDefinerExposure, 'schema_name' | 'function_name'> & {
          schema_name: unknown;
          function_name: unknown;
        }
      >;
      // schema_name/function_name chegam como `unknown` nos tipos gerados (são `name` no Postgres).
      return linhas.map(linha => ({
        ...linha,
        schema_name: String(linha.schema_name ?? ''),
        function_name: String(linha.function_name ?? ''),
      }));
    },
    staleTime: 60_000,
  });
}

export function useTopQueries(limit = 10) {
  return useQuery({
    queryKey: ['admin', 'diagnostics', 'top-queries', limit],
    queryFn: async (): Promise<TopQuery[]> => {
      const { data, error } = await supabase.rpc('admin_top_queries', { _limit: limit });
      if (error) throw error;
      return (data ?? []) as TopQuery[];
    },
    staleTime: 60_000,
  });
}

/**
 * Violações de CSP coletadas em produção. O header está em
 * `Content-Security-Policy-Report-Only` (vercel.json): o navegador só reporta,
 * não bloqueia. Esta lista é o que permite decidir se dá para sair do
 * Report-Only sem quebrar a aplicação.
 */
export function useCspViolations(limit = 100) {
  return useQuery({
    queryKey: ['admin', 'diagnostics', 'csp-violations', limit],
    queryFn: async (): Promise<CspViolation[]> => {
      const { data, error } = await supabase.rpc('fn_admin_csp_violations', {
        _limit: limit,
      });
      if (error) throw error;
      return (data ?? []) as CspViolation[];
    },
    staleTime: 60_000,
  });
}
