// Job de lote do auto-teste de integrações: o PRODUTOR que faltava.
//
// CONTEXTO
// A tela /admin/conexoes já tinha as duas pontas erradas do fluxo:
//   - configuração: AutoTestIntervalCard / FailureWindowCard gravam
//     public.integration_autotest_settings (intervalo, ligado/desligado, janela
//     de falha) desde 04/2026 — e nada no banco, no cron ou em
//     supabase/functions/ lia esses campos;
//   - consumo: AutoTestJobStatusCard lê a última linha de
//     public.integration_autotest_jobs — tabela em que NINGUÉM escrevia, então
//     o card mostrava "Nenhuma execução registrada." para sempre.
// Só existia o teste manual, uma conexão por clique
// (supabase/functions/test-integration-connection).
//
// O QUE ESTA FUNÇÃO FAZ
// Roda as sondas de todas as conexões habilitadas, reaproveitando as mesmas
// sondas do teste manual (`_shared/integration-probes.ts`), grava cada
// resultado em integration_health_checks com triggered_by = 'auto' (o mesmo
// histórico que os cinco cards de saúde já leem) e fecha uma linha de resumo em
// integration_autotest_jobs.
//
// AGENDAMENTO
// O pg_cron dispara de 5 em 5 minutos (piso da faixa configurável) e
// `decidirExecucao` compara o relógio com interval_minutes: é isso que faz o
// número digitado na tela valer. Tick fora da hora sai sem gravar nada — nem
// job, nem health check —, para não enterrar a última execução real do card.

import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { errorEnvelope, jsonResponse } from '../_shared/http-envelope.ts';
import { getServiceClient, getUserClient, UnauthorizedError } from '../_shared/auth-client.ts';
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { runConnectionProbe, type ConnectionRow } from '../_shared/integration-probes.ts';
import {
  collectErrors,
  validateUUID,
  validationErrorResponse,
} from '../_shared/validation.ts';
import { decidirExecucao } from './agendamento.ts';

/** Nome do lease em public.edge_job_locks. */
const NOME_DO_JOB = 'run-integration-autotests';
/**
 * TTL do lease: maior que o pior caso de um lote (cada sonda tem timeout de 8 a
 * 10 s), e curto o bastante para um run morto não travar o próximo ciclo.
 */
const TTL_DO_LOCK_SEGUNDOS = 10 * 60;

interface ResultadoDaConexao {
  connection_id: string;
  label: string;
  kind: string;
  status: 'success' | 'failure';
  latency_ms: number;
  error: string | null;
}

Deno.serve(
  withRequestId(NOME_DO_JOB, async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Job agendado, sem usuário para propagar: lê as credenciais salvas das
    // conexões e grava histórico/resumo que o próprio admin só pode ler.
    const supabase = getServiceClient(
      'job de cron do auto-teste de integracoes: le integration_connections e grava integration_health_checks/integration_autotest_jobs sem usuario na requisicao'
    );

    // Autorização: primeiro o crachá do cron (o agendador manda anon key +
    // X-Cron-Secret, nunca JWT humano), depois o caminho de admin/gestor para
    // execução sob demanda. Inverter a ordem mataria o job agendado em 401.
    try {
      const autorizadoPeloCron = await isAuthorizedCronRequest(req, async () => {
        const { data, error } = await supabase
          .from('_internal_secrets')
          .select('value')
          .eq('key', 'coaching_cron_secret')
          .maybeSingle();
        if (error) throw error;
        return (data as { value?: string | null } | null)?.value;
      });
      if (!autorizadoPeloCron) {
        const caller = await getUserClient(req);
        const { data: permitido, error: erroDePapel } = await caller.client.rpc(
          'is_admin_or_manager' as never,
          { _user_id: caller.userId } as never
        );
        if (erroDePapel) throw erroDePapel;
        if (!permitido) {
          return errorEnvelope('FORBIDDEN', 'forbidden', { requestId: ctx.requestId });
        }
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return errorEnvelope('UNAUTHORIZED', 'unauthorized', { requestId: ctx.requestId });
      }
      ctx.log('error', 'authorization_failed', {
        error: error instanceof Error ? error.message : String(error),
      });
      return errorEnvelope('INTERNAL_ERROR', 'authorization_unavailable', {
        status: 503,
        requestId: ctx.requestId,
      });
    }

    // Corpo opcional: o cron não manda payload; o admin sob demanda pode
    // apontar uma conexão específica em connection_id.
    let connectionId: string | undefined;
    const rawBody = await req.text();
    if (rawBody.trim()) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        return errorEnvelope('BAD_REQUEST', 'invalid_json', { requestId: ctx.requestId });
      }
      const connectionIdInput = (parsed as { connection_id?: unknown } | null)?.connection_id;
      const errors = collectErrors([
        validateUUID(connectionIdInput, 'connection_id', false),
      ]);
      if (errors.length > 0) {
        return validationErrorResponse(errors, corsHeaders);
      }
      if (typeof connectionIdInput === 'string') connectionId = connectionIdInput;
    }

    let lockHeld = false;
    let jobId: string | null = null;
    try {
      // Configuração da tela: é ela que manda no intervalo e no liga/desliga.
      const { data: settings, error: erroDeSettings } = await supabase
        .from('integration_autotest_settings')
        .select('interval_minutes, enabled')
        .limit(1)
        .maybeSingle();
      if (erroDeSettings) throw erroDeSettings;

      const configuracao = settings as
        | { interval_minutes: number | null; enabled: boolean | null }
        | null;

      const { data: ultimoJob, error: erroDoUltimoJob } = await supabase
        .from('integration_autotest_jobs')
        .select('started_at')
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (erroDoUltimoJob) throw erroDoUltimoJob;

      const ultimaExecucao = (ultimoJob as { started_at: string } | null)?.started_at ?? null;

      const decisao = decidirExecucao({
        habilitado: configuracao?.enabled ?? null,
        intervaloMinutos: configuracao?.interval_minutes ?? null,
        ultimaExecucao: ultimaExecucao ? new Date(ultimaExecucao) : null,
        agora: new Date(),
      });

      if (!connectionId && !decisao.devida) {
        ctx.log('info', 'autotest_tick_ignorado', { motivo: decisao.motivo });
        return jsonResponse(
          { executado: false, motivo: decisao.motivo },
          { requestId: ctx.requestId }
        );
      }

      // Mutex entre ticks: um lote lento não pode rodar sobreposto ao próximo
      // tick de 5 min. O lease expira por TTL, então run morto não trava a fila.
      const { data: lockAdquirido, error: erroDeLock } = await supabase.rpc('try_edge_job_lock', {
        _job_name: NOME_DO_JOB,
        _ttl_seconds: TTL_DO_LOCK_SEGUNDOS,
        _request_id: ctx.requestId,
      });
      if (erroDeLock) throw erroDeLock;
      if (lockAdquirido !== true) {
        ctx.log('info', 'autotest_tick_ignorado', { motivo: 'execucao_em_andamento' });
        return jsonResponse(
          { executado: false, motivo: 'execucao_em_andamento' },
          { requestId: ctx.requestId }
        );
      }
      lockHeld = true;

      let consultaConexoes = supabase
        .from('integration_connections')
        .select('id, kind, label, config')
        .eq('enabled', true);
      if (connectionId) consultaConexoes = consultaConexoes.eq('id', connectionId);
      const { data: conexoes, error: erroDeConexoes } = await consultaConexoes.order('label', {
        ascending: true,
      });
      if (erroDeConexoes) throw erroDeConexoes;

      const lista = (conexoes ?? []) as unknown as ConnectionRow[];

      const { data: jobCriado, error: erroAoAbrirJob } = await supabase
        .from('integration_autotest_jobs')
        .insert({ status: 'running', total: lista.length, succeeded: 0, failed: 0 })
        .select('id')
        .single();
      if (erroAoAbrirJob) throw erroAoAbrirJob;
      jobId = (jobCriado as { id: string }).id;

      ctx.log('info', 'autotest_lote_iniciado', { job_id: jobId, total: lista.length });

      const resultados: ResultadoDaConexao[] = [];
      let sucessos = 0;
      let falhas = 0;

      for (const conexao of lista) {
        const resultado = await runConnectionProbe(conexao);
        if (resultado.status === 'success') sucessos += 1;
        else falhas += 1;

        // Mesmo histórico do teste manual: os cards de saúde de /admin/conexoes
        // leem integration_health_checks e passam a enxergar as rodadas 'auto'.
        const { error: erroDoHealthCheck } = await supabase
          .from('integration_health_checks')
          .insert({
            connection_id: conexao.id,
            status: resultado.status,
            latency_ms: resultado.latency_ms,
            error: resultado.error,
            triggered_by: 'auto',
          });
        if (erroDoHealthCheck) {
          ctx.log('warn', 'autotest_health_check_nao_gravado', {
            connection_id: conexao.id,
            error: erroDoHealthCheck.message,
          });
        }

        resultados.push({
          connection_id: conexao.id,
          label: conexao.label,
          kind: conexao.kind,
          status: resultado.status,
          latency_ms: resultado.latency_ms,
          error: resultado.error,
        });
      }

      const { error: erroAoFecharJob } = await supabase
        .from('integration_autotest_jobs')
        .update({
          finished_at: new Date().toISOString(),
          status: 'completed',
          total: lista.length,
          succeeded: sucessos,
          failed: falhas,
          results: resultados,
        })
        .eq('id', jobId);
      if (erroAoFecharJob) throw erroAoFecharJob;

      ctx.log('info', 'autotest_lote_concluido', {
        job_id: jobId,
        total: lista.length,
        succeeded: sucessos,
        failed: falhas,
      });

      return jsonResponse(
        {
          executado: true,
          job_id: jobId,
          total: lista.length,
          succeeded: sucessos,
          failed: falhas,
          intervalo_minutos: decisao.devida ? decisao.intervaloMinutos : null,
        },
        { requestId: ctx.requestId }
      );
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : String(error);
      ctx.log('error', 'autotest_lote_falhou', { error: mensagem });
      // Fecha a linha DESTE run (nunca a de outro) para o card não mostrar
      // 'running' eterno quando o lote morre no meio.
      if (jobId) {
        try {
          await supabase
            .from('integration_autotest_jobs')
            .update({ finished_at: new Date().toISOString(), status: 'failed' })
            .eq('id', jobId);
        } catch (erroAoMarcarFalha) {
          ctx.log('warn', 'autotest_job_nao_marcado_como_falha', {
            error:
              erroAoMarcarFalha instanceof Error
                ? erroAoMarcarFalha.message
                : String(erroAoMarcarFalha),
          });
        }
      }
      return errorEnvelope('INTERNAL_ERROR', mensagem, { requestId: ctx.requestId });
    } finally {
      if (lockHeld) {
        try {
          // Só o detentor libera: um run que perdeu o lease por TTL não pode
          // apagar o lock de quem o herdou.
          await supabase.rpc('release_edge_job_lock', {
            _job_name: NOME_DO_JOB,
            _request_id: ctx.requestId,
          });
        } catch (erroAoLiberar) {
          ctx.log('warn', 'autotest_lock_nao_liberado', {
            error: erroAoLiberar instanceof Error ? erroAoLiberar.message : String(erroAoLiberar),
          });
        }
      }
    }
  })
);
