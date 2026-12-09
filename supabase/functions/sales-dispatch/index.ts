/**
 * Dispatcher Champions -> Finance.
 *
 * Toda venda do pedido (`orders`) vira uma linha em `sales_outbox`; este job
 * entrega ao `receber-venda` do Promo Finance com HMAC SHA-256, para o Finance
 * abrir o titulo em `contas_receber`.
 *
 * Entrega por linha: sucesso marca `delivered`, falha devolve para a fila com
 * backoff (5 tentativas antes de dead-letter) sem bloquear os demais itens.
 */
import { getServiceClient } from '../_shared/auth-client.ts';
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
import { buildEnvelope, isDelivered, signatureFor, type SalesOutboxRow } from './contract.ts';

const BATCH_SIZE = 25;
const MAX_ATTEMPTS = 5;

Deno.serve(
  withRequestId('sales-dispatch', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
    if (req.method !== 'POST') {
      return errorEnvelope('BAD_REQUEST', 'method_not_allowed', {
        status: 405,
        requestId: ctx.requestId,
      });
    }

    // Job de cron sem usuario: precisa ler e atualizar a fila sales_outbox por cima da RLS.
    const supabase = getServiceClient('sales-dispatch: drena sales_outbox para o Financeiro');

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
      if (errors.length > 0) return validationErrorResponse(errors, corsHeaders);
      if (typeof limit === 'number') requestedLimit = limit;
    }

    const authorized = await isAuthorizedCronRequest(req, async () => {
      const { data, error } = await supabase
        .from('_internal_secrets')
        .select('value')
        .eq('key', 'coaching_cron_secret')
        .maybeSingle();
      if (error) throw error;
      return (data as { value?: string | null } | null)?.value ?? null;
    });
    if (!authorized) {
      return errorEnvelope('UNAUTHORIZED', 'unauthorized', { requestId: ctx.requestId });
    }

    const secret = Deno.env.get('PROMO_FINANCE_WEBHOOK_SECRET');
    if (!secret) {
      return errorEnvelope('INTERNAL_ERROR', 'secret_not_configured', {
        status: 500,
        requestId: ctx.requestId,
        details: { hint: 'PROMO_FINANCE_WEBHOOK_SECRET ausente' },
      });
    }
    // Sem URL padrao: o host do Financeiro nao e' conhecido aqui e o receptor se chama
    // `receber-venda-aprovada`. Um padrao com host de mentira so fazia a fila falhar
    // por rede, longe da causa. Falhar alto e' melhor que enviar para lugar nenhum.
    const financeUrl = Deno.env.get('PROMO_FINANCE_VENDA_URL');
    if (!financeUrl || financeUrl.includes('<')) {
      return errorEnvelope('INTERNAL_ERROR', 'finance_url_not_configured', {
        status: 500,
        requestId: ctx.requestId,
        details: {
          hint: 'PROMO_FINANCE_VENDA_URL ausente; deve apontar para .../functions/v1/receber-venda-aprovada',
        },
      });
    }

    const { data: rows, error } = await supabase
      .from('sales_outbox')
      .select('id, event, payload, attempts')
      .eq('status', 'pending')
      .lte('next_attempt_at', new Date().toISOString())
      .order('created_at', { ascending: true })
      .limit(requestedLimit);
    if (error) {
      return errorEnvelope('INTERNAL_ERROR', 'queue_read_failed', {
        status: 500,
        requestId: ctx.requestId,
        details: { message: error.message },
      });
    }

    let delivered = 0;
    let failed = 0;
    for (const row of (rows ?? []) as SalesOutboxRow[]) {
      const envelope = buildEnvelope(row);
      const rawBody = JSON.stringify(envelope);
      const signature = await signatureFor(secret, rawBody);

      let status = 0;
      let failure: string | null = null;
      try {
        const resp = await fetchWithTimeout(financeUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-webhook-signature': signature },
          body: rawBody,
        }, 10_000);
        status = resp.status;
        if (!isDelivered(status)) failure = `http_${status}`;
      } catch (err) {
        failure = `network: ${(err as Error).message}`;
      }

      const attempts = (row as unknown as { attempts?: number }).attempts ?? 0;
      if (!failure) {
        delivered += 1;
        await supabase
          .from('sales_outbox')
          .update({ status: 'delivered', delivered_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq('id', row.id);
        continue;
      }

      failed += 1;
      const nextAttempts = attempts + 1;
      const dead = nextAttempts >= MAX_ATTEMPTS;
      const backoffMs = Math.min(2 ** nextAttempts * 60_000, 60 * 60_000);
      await supabase
        .from('sales_outbox')
        .update({
          status: dead ? 'dead' : 'pending',
          attempts: nextAttempts,
          last_error: failure,
          next_attempt_at: new Date(Date.now() + backoffMs).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', row.id);
    }

    return jsonResponse({ ok: true, processed: (rows ?? []).length, delivered, failed }, {
      status: 200,
      requestId: ctx.requestId,
    });
  }),
);
