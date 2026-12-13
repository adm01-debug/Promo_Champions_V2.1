import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { fetchWithTrace } from '../_shared/fetch-with-timeout.ts';
import { getServiceClient } from '../_shared/auth-client.ts';
import { isAuthorizedCronRequest } from '../_shared/cron-request-auth.ts';
import { hmacSha256Hex, signWebhookPayload } from '../_shared/webhook-auth.ts';
import { backoffMs, retryAfterMs, MAX_ATTEMPTS } from './backoff.ts';

// Etapa 184: fila de reenvio do webhook generico de saida.
//
// O dispatch original faz uma tentativa por destino. Quando o parceiro esta
// fora do ar, a entrega virava linha de auditoria e morria ali. Este sweeper
// roda no cron, pega as entregas que falharam e ainda nao esgotaram
// MAX_ATTEMPTS, reenvia com o mesmo corpo/assinatura do dispatch e reagenda
// com recuo exponencial + jitter, respeitando Retry-After (etapa 097).

const BATCH_SIZE = 20;
const HTTP_TIMEOUT_MS = 10_000;

function isSafeWebhookUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const privateIpv4 =
      /^(?:10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[0-1])\.)/;
    return (
      url.protocol === 'https:' &&
      host !== 'localhost' &&
      host !== '::1' &&
      !host.endsWith('.localhost') &&
      !privateIpv4.test(host)
    );
  } catch {
    return false;
  }
}

Deno.serve(
  withRequestId('dispatch-webhook-retry', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Metodo nao permitido' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = getServiceClient('dispatch-webhook-retry');
    const authorized = await isAuthorizedCronRequest(req, async () => {
      const { data } = await supabase
        .from('_internal_secrets')
        .select('value')
        .eq('key', 'coaching_cron_secret')
        .maybeSingle();
      return (data as { value?: string } | null)?.value ?? null;
    });
    if (!authorized) {
      return new Response(JSON.stringify({ error: 'Nao autorizado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: pendentes, error } = await supabase
      .from('webhook_deliveries')
      .select(
        'id, webhook_id, event_type, payload, attempts, webhooks(url, secret, headers, is_active)'
      )
      .eq('success', false)
      .eq('retry_exhausted', false)
      .not('next_retry_at', 'is', null)
      .lte('next_retry_at', new Date().toISOString())
      .lt('attempts', MAX_ATTEMPTS)
      .order('next_retry_at', { ascending: true })
      .limit(BATCH_SIZE);

    if (error) {
      ctx.log('error', 'retry_fetch_failed', { message: error.message });
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    type WebhookRow = {
      url?: string | null;
      secret?: string | null;
      headers?: Record<string, string> | null;
      is_active?: boolean | null;
    };
    type Pendente = {
      id: string;
      webhook_id: string;
      event_type: string;
      payload: Record<string, unknown>;
      attempts: number;
      webhooks: WebhookRow | WebhookRow[] | null;
    };

    const results: Array<Record<string, unknown>> = [];

    for (const row of (pendentes ?? []) as Pendente[]) {
      const wh = (Array.isArray(row.webhooks) ? row.webhooks[0] : row.webhooks) ?? null;
      const attempts = (row.attempts ?? 0) + 1;
      const nowIso = new Date().toISOString();

      if (!wh || wh.is_active === false) {
        // Webhook desligado ou removido: a fila nao pode ficar tentando para sempre.
        await supabase
          .from('webhook_deliveries')
          .update({
            attempts,
            retry_exhausted: true,
            next_retry_at: null,
            last_retry_at: nowIso,
            error_message: wh ? 'webhook_desativado' : 'webhook_removido',
          })
          .eq('id', row.id);
        results.push({ id: row.id, skipped: true, reason: wh ? 'inactive' : 'missing' });
        continue;
      }

      if (!isSafeWebhookUrl(wh.url)) {
        await supabase
          .from('webhook_deliveries')
          .update({
            attempts,
            retry_exhausted: true,
            next_retry_at: null,
            last_retry_at: nowIso,
            error_message: 'webhook_url_not_allowed',
          })
          .eq('id', row.id);
        results.push({ id: row.id, skipped: true, reason: 'url_not_allowed' });
        continue;
      }

      const body = JSON.stringify({
        event: row.event_type,
        data: row.payload,
        timestamp: nowIso,
      });
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Webhook-Event': row.event_type,
        'X-Webhook-Retry-Attempt': String(attempts),
        ...((wh.headers as Record<string, string>) || {}),
      };
      if (wh.secret) {
        headers['X-Webhook-Signature'] = await hmacSha256Hex(wh.secret, body);
        const signed = await signWebhookPayload(wh.secret, body);
        headers['X-Webhook-Timestamp'] = signed.timestamp;
        headers['X-Webhook-Signature-V2'] = signed.signature;
      }

      let status = 0;
      let respBody = '';
      let errMsg: string | null = null;
      let success = false;
      let raMs: number | null = null;

      try {
        const r = await fetchWithTrace(
          wh.url,
          { method: 'POST', headers, body },
          {
            timeoutMs: HTTP_TIMEOUT_MS,
            requestId: ctx.requestId,
            fnName: 'dispatch-webhook-retry',
            operation: 'webhook_retry',
            log: 'silent',
          }
        );
        status = r.status;
        respBody = (await r.text()).slice(0, 1000);
        success = r.ok;
        if (!success) {
          raMs = retryAfterMs(r.headers.get('Retry-After'));
          errMsg = `webhook_http_${r.status}`;
        }
      } catch (e) {
        errMsg = e instanceof Error ? e.message : String(e);
      }

      const exhausted = !success && attempts >= MAX_ATTEMPTS;
      const nextRetry = exhausted
        ? null
        : new Date(Date.now() + (raMs ?? backoffMs(attempts))).toISOString();

      await supabase
        .from('webhook_deliveries')
        .update({
          attempts,
          success,
          response_status: status,
          response_body: respBody,
          error_message: success ? null : errMsg,
          retry_exhausted: exhausted,
          next_retry_at: success ? null : nextRetry,
          last_retry_at: nowIso,
        })
        .eq('id', row.id);

      if (success) {
        await supabase
          .from('webhooks')
          .update({ last_success_at: nowIso, failure_count: 0 })
          .eq('id', row.webhook_id);
        ctx.log('info', 'webhook_retry_sent', {
          delivery_id: row.id,
          webhook_id: row.webhook_id,
          attempts,
          status,
        });
      } else if (exhausted) {
        ctx.log('error', 'webhook_retry_exhausted', {
          delivery_id: row.id,
          webhook_id: row.webhook_id,
          attempts,
          status,
          error: errMsg,
        });
      } else {
        ctx.log('warn', 'webhook_retry_failed', {
          delivery_id: row.id,
          webhook_id: row.webhook_id,
          attempts,
          status,
          next_retry_at: nextRetry,
        });
      }

      results.push({ id: row.id, success, status, attempts, exhausted });
    }

    return new Response(
      JSON.stringify({ processed: results.length, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  })
);