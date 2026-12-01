// PERF-01 — Alerta de WAL/replicação para canal de observabilidade.
//
// Lê `public.v_platform_wal_health` (via RPC admin-only
// `fn_admin_wal_health`) e dispara notificação em Slack (ou webhook
// genérico) quando qualquer um dos gatilhos abaixo é acionado:
//
//   • max_slot_lag_bytes  > MAX_SLOT_LAG_BYTES  (default 64 MiB)
//   • long_running_tx      > 0
//   • wal_size_bytes       > WAL_SIZE_ALERT_BYTES (default 500 MiB)
//
// Secrets requeridos:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   (auto-injetados)
//   SLACK_WEBHOOK_URL                          (opcional — sem ele o alerta
//                                               sai só pela escalação/e-mail)
//   WAL_MAX_SLOT_LAG_BYTES, WAL_SIZE_ALERT_BYTES (opcionais)
//
// Deploy: automaticamente pelo Lovable. Agende via cron pg_cron chamando
// esta função a cada 5 minutos.

import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import {
  CircuitBreakerOpenError,
  withEdgeCircuitBreaker,
} from "../_shared/circuit-breaker.ts";
import { withRetry } from "../_shared/retry.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";

import { escalateCriticalAlert, runbookUrl } from "../_shared/alert-escalation.ts";
import { parsePgSizePretty } from "../_shared/pg-size.ts";
const DEFAULT_SLOT_LAG = 64 * 1024 * 1024; // 64 MiB
const DEFAULT_WAL_SIZE = 500 * 1024 * 1024; // 500 MiB

function bytes(n: number): string {
  const units = ["B", "KiB", "MiB", "GiB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(1)} ${units[i]}`;
}

async function postSlack(
  webhook: string,
  text: string,
  blocks?: unknown,
  requestId?: string,
) {
  await withEdgeCircuitBreaker(
    "slack:wal-health-alert",
    async () => {
      await withRetry(
        async (_attempt, signal) => {
          const res = await fetchWithTimeout(webhook, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(blocks ? { text, blocks } : { text }),
            signal,
          });
          if (!res.ok) {
            const body = await res.text();
            if (res.status === 429 || res.status >= 500) throw res;
            throw new Error(
              `slack webhook ${res.status}: ${body.slice(0, 200)}`,
            );
          }
        },
        {
          maxAttempts: 3,
          baseDelayMs: 300,
          maxDelayMs: 3000,
          timeoutMs: 6_000,
          isRetryable: (err) =>
            err instanceof Response
              ? err.status === 429 || err.status >= 500
              : (err as { name?: string })?.name === "AbortError" ||
                (err as { name?: string })?.name === "TypeError",
          telemetry: {
            functionName: "wal-health-alert",
            operation: "slack_post",
            requestId: requestId ?? null,
          },
        },
      );
    },
    { failureThreshold: 3, resetTimeout: 60_000, timeoutMs: 20_000 },
  );
}

Deno.serve(
  withRequestId("wal-health-alert", async (req, ctx) => {
    const corsHeaders = getCorsHeaders(req);
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }

    try {
      const url = Deno.env.get("SUPABASE_URL")!;
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const slack = Deno.env.get("SLACK_WEBHOOK_URL");
      const maxLag = Number(
        Deno.env.get("WAL_MAX_SLOT_LAG_BYTES") ?? DEFAULT_SLOT_LAG,
      );
      const maxWal = Number(
        Deno.env.get("WAL_SIZE_ALERT_BYTES") ?? DEFAULT_WAL_SIZE,
      );

      const supabase = createClient(url, serviceKey, {
        auth: { persistSession: false },
      });

      // Autorização: apenas chamada interna (service_role ou X-Cron-Secret do pg_cron).
      try {
        const authorized = await isAuthorizedCronRequest(req, async () => {
          const { data, error } = await supabase
            .from("_internal_secrets")
            .select("value")
            .eq("key", "coaching_cron_secret")
            .maybeSingle();
          if (error) throw error;
          return (data as { value?: string | null } | null)?.value;
        });
        if (!authorized) {
          return new Response(
            JSON.stringify({ error: "unauthorized", requestId: ctx.requestId }),
            {
              status: 401,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            },
          );
        }
      } catch (error) {
        ctx.log("error", "authorization_failed", {
          error: error instanceof Error ? error.message : String(error),
        });
        return new Response(
          JSON.stringify({
            error: "authorization_unavailable",
            requestId: ctx.requestId,
          }),
          {
            status: 503,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      // Lê a view (service_role tem SELECT total).
      //
      // Os nomes abaixo são os reais da view (migration 20260711134320:123-137
      // e tipos gerados). O select anterior pedia `wal_size_bytes` e
      // `long_running_tx`, que NÃO EXISTEM: a view tem `wal_dir_size` e
      // `long_running_tx_count`. PostgREST devolvia erro de coluna
      // desconhecida e a função lançava em toda execução — nunca produziu um
      // alerta de WAL.
      const { data, error } = await supabase
        .from("v_platform_wal_health")
        .select(
          "active_slots, inactive_slots, max_slot_lag_bytes, long_running_tx_count, wal_dir_size, oldest_tx_age_seconds",
        )
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("v_platform_wal_health returned no rows");

      const alerts: string[] = [];

      // `max_slot_lag_bytes` e `wal_dir_size` são pg_size_pretty (texto, ex.
      // "64 MB"), apesar do nome da primeira. Number() devolvia NaN e
      // `NaN > limite` é sempre false: o alerta de lag jamais subia.
      const slotLag = parsePgSizePretty(data.max_slot_lag_bytes);
      const walSize = parsePgSizePretty(data.wal_dir_size);
      const longTx = Number(data.long_running_tx_count ?? 0);
      const activeSlots = Number(data.active_slots ?? 0);

      // Parsing falhou = problema de observabilidade, não "está tudo bem".
      if (slotLag === null || walSize === null) {
        ctx.log("warn", "wal_health_tamanho_ilegivel", {
          max_slot_lag_bytes: data.max_slot_lag_bytes,
          wal_dir_size: data.wal_dir_size,
        });
        alerts.push(
          "⚠️ *Tamanho ilegível na view* — `max_slot_lag_bytes`/`wal_dir_size` " +
            "não puderam ser convertidos para bytes; limites não foram avaliados",
        );
      }

      if (slotLag !== null && slotLag > maxLag) {
        alerts.push(
          `🔴 *Replication slot lag* — ${bytes(slotLag)} (limite ${
            bytes(maxLag)
          })`,
        );
      }
      if (longTx > 0) {
        alerts.push(`🟠 *Long-running transactions*: ${longTx}`);
      }
      if (walSize !== null && walSize > maxWal) {
        alerts.push(
          `🟡 *WAL size acima do limite* — ${bytes(walSize)} (limite ${
            bytes(maxWal)
          })`,
        );
      }

      if (alerts.length === 0) {
        return new Response(
          JSON.stringify({ ok: true, alerts: [], snapshot: data }),
          {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      const text =
        `*[WAL Health Alert]* ${alerts.length} evento(s)\n` +
        alerts.join("\n") +
        `\n\nRunbook: ${runbookUrl("wal-health")}`;

      // Sem SLACK_WEBHOOK_URL o alerta NÃO é abortado: segue pela escalação
      // abaixo (Slack de escalação / e-mail Resend aos admins). Antes esta
      // função devolvia 503 antes de checar qualquer coisa, então o alerta de
      // saúde do WAL não chegava a ninguém.
      if (slack) {
        await postSlack(
        slack,
        text,
        [
          { type: "section", text: { type: "mrkdwn", text } },
          {
            type: "context",
            elements: [
              {
                type: "mrkdwn",
                text: `slots_ativos=${activeSlots} • slots_inativos=${
                  Number(data.inactive_slots ?? 0)
                } • wal=${data.wal_dir_size ?? "?"} • max_lag=${
                  data.max_slot_lag_bytes ?? "?"
                } • long_tx=${longTx} • tx_mais_antiga=${
                  Number(data.oldest_tx_age_seconds ?? 0)
                }s`,
              },
            ],
          },
        ],
        ctx.requestId,
        );
      }

      // ALERT-ESCAL: alertas de WAL são sempre críticos — escala para canal
      // externo dedicado (Slack de escalação / Resend) quando configurado.
      const escal = await escalateCriticalAlert({
        title: `WAL Health Alert — ${alerts.length} evento(s)`,
        lines: alerts,
        runbook: "wal-health",
        requestId: ctx.requestId,
        source: "wal-health-alert",
      });
      if (escal.slack === "failed" || escal.email === "failed") {
        ctx.log("warn", "alert_escalation_partial", { ...escal });
      }

      return new Response(
        JSON.stringify({ ok: true, alerts, snapshot: data }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (e instanceof CircuitBreakerOpenError) {
        ctx.log("warn", "slack_circuit_open", {
          circuit: "slack:wal-health-alert",
        });
        return new Response(
          JSON.stringify({
            ok: false,
            degraded: true,
            reason: "slack_circuit_open",
          }),
          {
            status: 503,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      ctx.log("error", "wal_health_alert_failed", { error: msg });
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }),
);
