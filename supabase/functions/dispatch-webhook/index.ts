import { getCorsHeaders } from '../_shared/cors.ts';
import { withRequestId } from '../_shared/request-id.ts';
import { fetchWithTrace } from '../_shared/fetch-with-timeout.ts';
import {
  withEdgeCircuitBreaker,
  CircuitBreakerOpenError,
} from '../_shared/circuit-breaker.ts';
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from '../_shared/auth-client.ts';
import { isInternalServiceRequest } from '../_shared/internal-service-auth.ts';
import { hmacSha256Hex, signWebhookPayload } from '../_shared/webhook-auth.ts';

interface DispatchRequest {
  webhook_id?: string;
  event_type: string;
  payload: Record<string, unknown>;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
  withRequestId('dispatch-webhook', async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Método não permitido' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Dois chamadores legítimos, e só esses dois:
    //
    //  (a) a tela de Webhooks, com JWT de usuário admin/gestor — o caminho
    //      abaixo, inalterado;
    //  (b) `webhook-outbox-drain`, que entrega os nove eventos de negócio da
    //      fila `webhook_outbox` (20261208530000). Esse é máquina-a-máquina:
    //      não existe JWT de usuário a propagar, porque o evento nasceu numa
    //      trigger de banco. Vem com a service_role, do mesmo jeito que
    //      `winloss-webhook-dispatcher` já aceita o drain de win/loss.
    //
    // Sem (b) a fila não teria como ser drenada, e os nove eventos seguiriam
    // sem entrega — que é justamente o furo que o outbox fecha.
    // `isInternalServiceRequest` compara o Authorization com a service_role em
    // tempo constante e não toca no banco — então o guard-rail de
    // authz_test.ts continua valendo: nenhum client de serviço é criado antes
    // do RBAC do caminho (a).
    const chamadaInterna = isInternalServiceRequest(req);

    // Esta operação faz chamadas HTTP externas; exige JWT real e role operacional.
    let auth: Awaited<ReturnType<typeof getUserClient>> | null = null;
    try {
      if (!chamadaInterna) auth = await getUserClient(req);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return new Response(JSON.stringify({ error: 'Token inválido ou expirado' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      ctx.log('error', 'auth_error', { error: error instanceof Error ? error.message : String(error) });
      return new Response(
        JSON.stringify({ error: 'Não foi possível validar a autenticação' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // A tabela webhooks já restringe gestão a admin/manager; a edge repete a
    // mesma regra antes de usar service_role e disparar destinos externos.
    const { data: isAdminOrManager, error: roleError } = auth
      ? await auth.client.rpc(
          'is_admin_or_manager' as never,
          { _user_id: auth.userId } as never
        )
      : { data: true, error: null };
    if (roleError) {
      ctx.log('error', 'role_check_error', { error: roleError.message });
      return new Response(
        JSON.stringify({ error: 'Não foi possível confirmar as permissões' }),
        {
          status: 503,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
    if (!isAdminOrManager) {
      return new Response(
        JSON.stringify({
          error: 'Sem permissão: role de administrador ou gestor é obrigatória',
        }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    try {
      const body = await req.json();
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return new Response(JSON.stringify({ error: 'JSON inválido' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { event_type, payload, webhook_id }: DispatchRequest = body;

      if (
        typeof event_type !== 'string' ||
        !event_type.trim() ||
        !payload ||
        typeof payload !== 'object' ||
        Array.isArray(payload) ||
        (webhook_id !== undefined &&
          (typeof webhook_id !== 'string' || !UUID_RE.test(webhook_id)))
      ) {
        return new Response(
          JSON.stringify({ error: 'event_type and payload are required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const supabase = getServiceClient(
        'dispatch-webhook lê segredos de webhooks e grava entregas após RBAC'
      );

      // Find matching webhooks
      let q = supabase
        .from('webhooks')
        .select('id, url, headers, secret, failure_count')
        .eq('is_active', true);
      if (webhook_id) q = q.eq('id', webhook_id);
      else q = q.contains('events', [event_type]);
      q = q.limit(100);

      const { data: webhooks, error } = await q;
      if (error) throw error;

      const results = [];
      const deliveryRows: Record<string, unknown>[] = [];
      const webhookUpdateOps: Array<PromiseLike<unknown>> = [];
      const nowIso = new Date().toISOString();

      // D013: a aba "Dominios Liberados" so vale se a entrega a respeitar. O
      // `is_webhook_host_allowed` bloqueia rede privada E exige o host na
      // allowlist — com a lista vazia nada sai, como o painel promete.
      const hostAllowed = new Map<string, boolean>();
      const allowlistFor = async (url: string): Promise<boolean> => {
        let host: string;
        try {
          host = new URL(url).hostname;
        } catch {
          return false;
        }
        if (!hostAllowed.has(host)) {
          const { data, error: allowlistError } = await supabase.rpc(
            'is_webhook_host_allowed' as never,
            { p_host: host } as never
          );
          // Falha na checagem fecha a porta: webhook nao pode sair sem allowlist.
          hostAllowed.set(host, !allowlistError && data === true);
        }
        return hostAllowed.get(host) === true;
      };

      // Phase 1: sequential HTTP dispatch (each endpoint is independent but ordering is preserved)
      for (const wh of webhooks ?? []) {
        const start = Date.now();
        const body = JSON.stringify({
          event: event_type,
          data: payload,
          timestamp: nowIso,
        });
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Webhook-Event': event_type,
          ...((wh.headers as Record<string, string>) || {}),
        };
        if (wh.secret) {
          // Legado: HMAC do corpo apenas, mantido para receptores ja integrados.
          headers['X-Webhook-Signature'] = await hmacSha256Hex(wh.secret, body);
          const signed = await signWebhookPayload(wh.secret, body);
          headers['X-Webhook-Timestamp'] = signed.timestamp;
          headers['X-Webhook-Signature-V2'] = signed.signature;
        }

        let status = 0,
          respBody = '',
          errMsg: string | null = null,
          success = false;
        if (!isSafeWebhookUrl(wh.url)) {
          errMsg = 'webhook_url_not_allowed';
        } else if (!(await allowlistFor(wh.url))) {
          errMsg = 'webhook_host_not_allowed';
        } else
          try {
            await withEdgeCircuitBreaker(
              `webhook:${wh.id}`,
              async () => {
                const r = await fetchWithTrace(wh.url, {
                  method: 'POST',
                  headers,
                  body,
                }, {
                  timeoutMs: 10_000,
                  requestId: ctx.requestId,
                  fnName: 'dispatch-webhook',
                  operation: 'webhook_dispatch',
                  log: 'silent',
                });
                status = r.status;
                respBody = (await r.text()).slice(0, 1000);
                success = r.ok;
                if (!r.ok) throw new Error(`webhook_http_${r.status}`);
              },
              { failureThreshold: 5, resetTimeout: 30_000, timeoutMs: 10_000 }
            );
          } catch (e) {
            if (e instanceof CircuitBreakerOpenError) {
              errMsg = 'circuit_open';
              status = 0;
              success = false;
            } else if (!errMsg) {
              errMsg = e instanceof Error ? e.message : String(e);
            }
          }

        const duration = Date.now() - start;

        deliveryRows.push({
          webhook_id: wh.id,
          event_type,
          payload,
          response_status: status,
          response_body: respBody,
          error_message: errMsg,
          success,
          duration_ms: duration,
          // Etapa 184: a primeira falha ja entra na fila de reenvio
          // (dispatch-webhook-retry roda no cron a cada 5 min).
          ...(success
            ? {}
            : { next_retry_at: new Date(Date.now() + 60_000).toISOString() }),
        });

        webhookUpdateOps.push(
          supabase
            .from('webhooks')
            .update({
              last_triggered_at: nowIso,
              ...(success
                ? { last_success_at: nowIso, failure_count: 0 }
                : {
                    last_failure_at: nowIso,
                    failure_count:
                      ((wh as { failure_count?: number }).failure_count ?? 0) + 1,
                  }),
            })
            .eq('id', wh.id)
        );

        results.push({ webhook_id: wh.id, success, status, duration });
      }

      // Phase 2: batch all DB writes in parallel
      await Promise.all([
        deliveryRows.length > 0
          ? supabase.from('webhook_deliveries').insert(deliveryRows)
          : Promise.resolve(),
        ...webhookUpdateOps,
      ]);

      return new Response(JSON.stringify({ dispatched: results.length, results }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } catch (e) {
      ctx.log('error', 'dispatch_failed', { error: e instanceof Error ? e.message : String(e) });
      return new Response(
        JSON.stringify({ error: e instanceof Error ? e.message : 'Unknown' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }
  })
);
