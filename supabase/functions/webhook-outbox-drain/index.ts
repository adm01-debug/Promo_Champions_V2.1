/**
 * Drena a fila `webhook_outbox` para a `dispatch-webhook`.
 *
 * POR QUE ISSO EXISTE
 *
 * A tela de Webhooks oferece nove eventos de negócio (deal.created, deal.won,
 * client.created, task.completed, approval.decided etc.). Medido em
 * 02/12/2026, NENHUM deles tinha produtor: o único `invoke` de
 * `dispatch-webhook` em todo o repositório era o botão "testar" da própria
 * tela (`src/hooks/useWebhooks.ts:173`), com `event_type` 'test.ping'. Quem
 * cadastrava uma URL e marcava os eventos nunca recebia nada.
 *
 * A migration 20261208530000 ligou os produtores (triggers em sales, clients,
 * tasks e approval_requests) numa fila. Esta function é o consumidor:
 *
 *   claim_webhook_outbox reserva um lote -> uma chamada a dispatch-webhook por
 *   linha -> finish_webhook_outbox marca delivered, devolve para a fila com
 *   backoff exponencial, ou manda para dead após 5 tentativas.
 *
 * Uma linha que falha não bloqueia as demais, e o retry com backoff é o
 * segundo furo que o audit apontava: o laço da dispatch-webhook faz uma única
 * tentativa por webhook, então 30 segundos de indisponibilidade no destino
 * perdiam o evento para sempre.
 */
import { getServiceClient, getServiceRoleKey } from '../_shared/auth-client.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { errorEnvelope, jsonResponse } from '../_shared/http-envelope.ts';
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { fetchWithTimeout } from '../_shared/fetch-with-timeout.ts';
import {
  collectErrors,
  validateNumber,
  validationErrorResponse,
} from '../_shared/validation.ts';
import {
  buildDispatchBody,
  isDispatched,
  mensagemDeErro,
  type WebhookOutboxRow,
} from './contract.ts';

const BATCH_SIZE = 25;
/** A dispatch-webhook faz fan-out para até 100 webhooks com HTTP externo. */
const DISPATCH_TIMEOUT_MS = 20_000;

Deno.serve(
  withRequestId('webhook-outbox-drain', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }
    if (req.method !== 'POST') {
      return errorEnvelope('BAD_REQUEST', 'method_not_allowed', {
        status: 405,
        requestId: ctx.requestId,
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    if (!supabaseUrl) {
      return errorEnvelope('INTERNAL_ERROR', 'supabase_env_missing', {
        status: 503,
        requestId: ctx.requestId,
      });
    }
    // Fila global de todos os tenants: nao ha usuario na requisicao do cron,
    // entao o RLS de `webhook_outbox` bloquearia o claim. O client vem do
    // helper, que valida SUPABASE_URL/SERVICE_ROLE_KEY e explica o bypass.
    let supabase;
    try {
      supabase = getServiceClient('drenar fila global webhook_outbox em job de cron');
    } catch {
      return errorEnvelope('INTERNAL_ERROR', 'supabase_env_missing', {
        status: 503,
        requestId: ctx.requestId,
      });
    }

    // Corpo opcional: o cron manda só `scheduled_at`. `limit` serve para
    // reprocessar a fila à mão sem esperar o próximo ciclo.
    let requestedLimit = BATCH_SIZE;
    const requestBody = await req.text();
    if (requestBody.trim()) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(requestBody);
      } catch {
        return errorEnvelope('BAD_REQUEST', 'invalid_json', { requestId: ctx.requestId });
      }
      const limit = (parsed as { limit?: unknown } | null)?.limit;
      const errors = collectErrors([
        validateNumber(limit, 'limit', { min: 1, max: 100, integer: true }),
      ]);
      if (errors.length > 0) {
        return validationErrorResponse(errors, corsHeaders);
      }
      if (typeof limit === 'number') requestedLimit = limit;
    }

    const cronSecret = await supabase
      .from('_internal_secrets')
      .select('value')
      .eq('key', 'coaching_cron_secret')
      .maybeSingle();

    const authorized = await isAuthorizedCronRequest(req, async () => {
      if (cronSecret.error) throw cronSecret.error;
      return (cronSecret.data as { value?: string | null } | null)?.value;
    });
    if (!authorized) {
      return errorEnvelope('UNAUTHORIZED', 'unauthorized', { requestId: ctx.requestId });
    }

    const { data: batch, error: claimError } = await supabase.rpc(
      'claim_webhook_outbox' as never,
      { p_limit: requestedLimit } as never,
    );
    if (claimError) {
      ctx.log('error', 'webhook_outbox_claim_failed', { error: claimError.message });
      return errorEnvelope('INTERNAL_ERROR', 'claim_failed', { requestId: ctx.requestId });
    }

    const rows = (Array.isArray(batch) ? batch : []) as WebhookOutboxRow[];
    if (rows.length === 0) {
      return jsonResponse(
        { claimed: 0, dispatched: 0, failed: 0 },
        { requestId: ctx.requestId },
      );
    }

    const dispatchUrl = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/dispatch-webhook`;
    const serviceRoleKey = getServiceRoleKey(
      'webhook-outbox-drain encadeia dispatch-webhook sem JWT de usuario',
    );

    let dispatched = 0;
    let failed = 0;

    for (const row of rows) {
      let outcome: { ok: boolean; error?: string };
      try {
        const response = await fetchWithTimeout(
          dispatchUrl,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              // A dispatch-webhook aceita JWT de usuário admin/gestor OU a
              // service_role (isInternalServiceRequest). Aqui a chamada é
              // máquina-a-máquina: o evento nasceu numa trigger de banco,
              // não há JWT de usuário a propagar.
              Authorization: `Bearer ${serviceRoleKey}`,
              'X-Request-Id': ctx.requestId,
            },
            body: JSON.stringify(buildDispatchBody(row)),
          },
          DISPATCH_TIMEOUT_MS,
        );
        const bodyText = await response.text();
        outcome = isDispatched(response.status)
          ? { ok: true }
          : { ok: false, error: mensagemDeErro(response.status, bodyText) };
      } catch (error) {
        outcome = {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }

      const { error: finishError } = await supabase.rpc(
        'finish_webhook_outbox' as never,
        { p_ids: [row.id], p_ok: outcome.ok, p_error: outcome.error ?? null } as never,
      );

      if (outcome.ok) {
        dispatched += 1;
      } else {
        failed += 1;
        ctx.log('warn', 'webhook_outbox_dispatch_failed', {
          outbox_id: row.id,
          event: row.event,
          attempts: row.attempts,
          error: outcome.error,
          finish_error: finishError?.message ?? null,
        });
      }
    }

    ctx.log('info', 'webhook_outbox_drain_finished', {
      claimed: rows.length,
      dispatched,
      failed,
    });

    return jsonResponse(
      { claimed: rows.length, dispatched, failed },
      { requestId: ctx.requestId },
    );
  }),
);
