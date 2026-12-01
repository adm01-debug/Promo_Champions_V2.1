/**
 * Drena a fila de eventos de win/loss para o `winloss-webhook-dispatcher`.
 *
 * O dispatcher recebe o payload de UM evento e faz o fan-out para as
 * assinaturas (com retry, DLQ e timeline proprios). Faltava quem produzisse e
 * entregasse esse evento: medido em 01/12/2026, o dispatcher nao tinha cron
 * nenhum e o unico chamador no repo era o replay manual de dead-letter, ou
 * seja, nenhum webhook de fechamento era entregue em operacao normal.
 *
 * Fluxo: claim_winloss_outbox reserva um lote -> uma chamada ao dispatcher por
 * linha -> finish_winloss_outbox marca delivered, devolve para a fila com
 * backoff, ou manda para dead apos 5 tentativas. Uma linha que falha nao
 * bloqueia as demais.
 */
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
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
import { buildDispatcherBody, isDispatched, type WinlossOutboxRow } from './contract.ts';

const BATCH_SIZE = 25;
/** O dispatcher faz retry 3x por assinante; 20s cobre o pior caso de um lote. */
const DISPATCH_TIMEOUT_MS = 20_000;

Deno.serve(
  withRequestId('winloss-webhook-drain', async (req, ctx) => {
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
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) {
      return errorEnvelope('INTERNAL_ERROR', 'supabase_env_missing', {
        status: 503,
        requestId: ctx.requestId,
      });
    }
    const supabase = createClient(supabaseUrl, serviceKey);

    // Corpo opcional: o cron manda so `scheduled_at`. `limit` serve para
    // reprocessar a fila a mao sem esperar o proximo ciclo.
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
      'claim_winloss_outbox' as never,
      { p_limit: requestedLimit } as never,
    );
    if (claimError) {
      ctx.log('error', 'winloss_claim_failed', { error: claimError.message });
      return errorEnvelope('INTERNAL_ERROR', 'claim_failed', { requestId: ctx.requestId });
    }

    const rows = (Array.isArray(batch) ? batch : []) as WinlossOutboxRow[];
    if (rows.length === 0) {
      return jsonResponse(
        { claimed: 0, dispatched: 0, failed: 0 },
        { requestId: ctx.requestId },
      );
    }

    const dispatcherUrl = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/winloss-webhook-dispatcher`;
    const secretValue = (cronSecret.data as { value?: string | null } | null)?.value ?? '';

    let dispatched = 0;
    let failed = 0;

    for (const row of rows) {
      let outcome: { ok: boolean; error?: string };
      try {
        const response = await fetchWithTimeout(
          dispatcherUrl,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              // O dispatcher aceita JWT de usuario OU o segredo de cron; aqui
              // a chamada e maquina-a-maquina, entao vai pelo segredo.
              Authorization: `Bearer ${serviceKey}`,
              'X-Cron-Secret': secretValue,
              'X-Request-Id': ctx.requestId,
            },
            body: JSON.stringify(buildDispatcherBody(row)),
          },
          DISPATCH_TIMEOUT_MS,
        );
        const bodyText = await response.text();
        outcome = isDispatched(response.status)
          ? { ok: true }
          : { ok: false, error: `HTTP ${response.status}: ${bodyText.slice(0, 300)}` };
      } catch (error) {
        outcome = {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }

      const { error: finishError } = await supabase.rpc(
        'finish_winloss_outbox' as never,
        { p_ids: [row.id], p_ok: outcome.ok, p_error: outcome.error ?? null } as never,
      );

      if (outcome.ok) {
        dispatched += 1;
      } else {
        failed += 1;
        ctx.log('warn', 'winloss_dispatch_failed', {
          outbox_id: row.id,
          event: row.event,
          attempts: row.attempts,
          error: outcome.error,
          finish_error: finishError?.message ?? null,
        });
      }
    }

    ctx.log('info', 'winloss_drain_finished', {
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
