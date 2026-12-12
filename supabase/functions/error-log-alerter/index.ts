// Error Log Alerter — quem lê `error_logs` e avisa alguém.
//
// Antes desta função, `src/lib/errorTracking.ts` gravava em `error_logs` e
// ninguém era notificado: o front dizia "a equipe já foi notificada" e era
// falso. Esta função fecha o ciclo — roda por pg_cron a cada 10 min, agrupa
// reincidências (ver _shared/error-log-aggregate.ts), cria notificação para os
// admins e escala por Slack/e-mail quando a severidade é crítica.
//
// Dedupe fica no banco (`fn_admin_get_new_error_logs` só devolve o que ainda não
// foi alertado; `fn_admin_mark_error_logs_alerted` fecha o ciclo). Se o insert de
// notificações falhar, nada é marcado — o próximo tick reprocessa.
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";
import { getServiceClient } from "../_shared/auth-client.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { validateNotificationBatch } from "../_shared/notification-categories.ts";
import { escalateCriticalAlert } from "../_shared/alert-escalation.ts";
import { exportOperationalMetrics } from "../_shared/metrics-exporter.ts";
import {
  aggregateErrors,
  isAlwaysAlertSeverity,
  fingerprintOf,
  selectAlertable,
  type ErrorGroup,
  type ErrorLogRow,
} from "../_shared/error-log-aggregate.ts";

interface DBErrorLog extends ErrorLogRow {
  id: string;
}

const RUNBOOK = "docs/runbooks/error-logs.md";

function priorityFor(group: ErrorGroup): "critical" | "high" | "medium" {
  if (isAlwaysAlertSeverity(group.severity)) return "critical";
  return group.count >= 20 ? "high" : "medium";
}

function titleFor(group: ErrorGroup): string {
  const onde = group.component ? `${group.component}` : "app";
  const label = group.count === 1 ? "erro" : `${group.count} erros iguais`;
  return `${label} em ${onde}`.slice(0, 200);
}

function messageFor(group: ErrorGroup): string {
  const janela = `${new Date(group.firstSeen).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} → ${
    new Date(group.lastSeen).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
  }`;
  return [
    `Ocorrências: ${group.count} (${janela})`,
    `Severidade: ${group.severity} · Categoria: ${group.category}`,
    `Erro: ${group.sample}`,
  ].join("\n").slice(0, 2000);
}

Deno.serve(withRequestId("error-log-alerter", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const { requestId, log } = ctx;
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method_not_allowed", requestId }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    let admin;
    try {
      // service_role porque o cron nao tem sessao de usuario: ele le
      // `_internal_secrets` e varre `error_logs` de todos os clientes.
      admin = getServiceClient("error-log-alerter: cron sem sessao le error_logs de todos os clientes");
    } catch (error) {
      log("error", "Supabase service credentials missing", {
        motivo: error instanceof Error ? error.message : String(error),
      });
      return new Response(JSON.stringify({ error: "service_not_configured", requestId }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    try {
      const authorized = await isAuthorizedCronRequest(req, async () => {
        const { data, error } = await admin
          .from("_internal_secrets")
          .select("value")
          .eq("key", "coaching_cron_secret")
          .maybeSingle();
        if (error) throw error;
        return (data as { value?: string | null } | null)?.value;
      });
      if (!authorized) {
        return new Response(JSON.stringify({ error: "unauthorized", requestId }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } catch (error) {
      log("error", "Cron authorization unavailable", {
        error: error instanceof Error ? error.message : String(error),
      });
      return new Response(JSON.stringify({ error: "authorization_unavailable", requestId }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const sinceMinutes = Math.min(
      Math.max(parseInt(url.searchParams.get("since_minutes") ?? "60", 10) || 60, 5),
      1440,
    );
    const envThreshold = parseInt(Deno.env.get("ERROR_LOG_ALERT_THRESHOLD") ?? "5", 10);
    const threshold = Number.isFinite(envThreshold) && envThreshold > 0 ? envThreshold : 5;

    const { data: logs, error: lErr } = await admin.rpc("fn_admin_get_new_error_logs", {
      _since_minutes: sinceMinutes,
    });
    if (lErr) {
      log("error", "rpc fn_admin_get_new_error_logs failed", { error: lErr.message });
      return new Response(JSON.stringify({ error: lErr.message, requestId }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const rows = (logs ?? []) as DBErrorLog[];
    if (rows.length === 0) {
      log("info", "no new error logs", { sinceMinutes });
      return new Response(
        JSON.stringify({ ok: true, errors: 0, groups: 0, notified: 0, requestId }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const groups = aggregateErrors(rows);
    const alertable = selectAlertable(groups, { threshold });
    if (alertable.length === 0) {
      log("info", "error logs below threshold", { errors: rows.length, groups: groups.length, threshold });
      return new Response(
        JSON.stringify({ ok: true, errors: rows.length, groups: groups.length, notified: 0, requestId }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: admins, error: aErr } = await admin
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin")
      .limit(100);
    if (aErr) {
      log("error", "failed loading admins", { error: aErr.message });
      return new Response(JSON.stringify({ error: aErr.message, requestId }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const adminIds = (admins ?? []).map((r) => r.user_id as string);

    const notifRows: Array<Record<string, unknown>> = [];
    for (const group of alertable) {
      for (const userId of adminIds) {
        notifRows.push({
          user_id: userId,
          type: "system",
          category: "system",
          priority: priorityFor(group),
          title: titleFor(group),
          message: messageFor(group),
          icon: "alert-triangle",
          action_url: "/admin/saude-operacional",
          action_label: "Ver saúde operacional",
          metadata: {
            source: "error-log-alerter",
            fingerprint: group.fingerprint,
            severity: group.severity,
            category_label: group.category,
            component: group.component,
            occurrences: group.count,
            first_seen: group.firstSeen,
            last_seen: group.lastSeen,
          },
        });
      }
    }

    let notifiedTotal = 0;
    if (notifRows.length > 0) {
      const validated = validateNotificationBatch(notifRows);
      const { error: nErr } = await admin.from("notifications").insert(validated);
      if (nErr) {
        log("error", "batch insert notifications failed", { error: nErr.message });
        // Não marca como alertado: próximo tick tenta de novo.
        return new Response(JSON.stringify({ error: nErr.message, requestId }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      notifiedTotal = validated.length;
    } else {
      log("warn", "no admins to notify", { groups: alertable.length });
    }

    // Marca apenas as linhas que entraram em algum grupo alertável.
    const alertableFingerprints = new Set(alertable.map((g) => g.fingerprint));
    const idsToMark = rows.filter((r) => alertableFingerprints.has(fingerprintOf(r))).map((r) => r.id);
    let marked = false;
    if (idsToMark.length > 0) {
      const { error: markErr } = await admin.rpc("fn_admin_mark_error_logs_alerted", {
        _error_log_ids: idsToMark,
      });
      if (markErr) {
        log("warn", "mark alerted failed", { error: markErr.message, ids: idsToMark.length });
      } else {
        marked = true;
      }
    }

    const criticalGroups = alertable.filter((g) => isAlwaysAlertSeverity(g.severity));
    if (criticalGroups.length > 0) {
      const lines = criticalGroups.slice(0, 5).map(
        (g) => `• [${g.severity}] ${g.component ?? "app"} — ${g.count}x — ${g.sample.split("\n")[0]}`,
      );
      const escalation = await escalateCriticalAlert({
        title: `${criticalGroups.length} erro(s) crítico(s) no app`,
        lines: [...lines, `Janela: últimos ${sinceMinutes} min · Runbook: ${RUNBOOK}`],
        runbook: RUNBOOK,
        requestId,
        source: "error-log-alerter",
      });
      log("warn", "critical error escalated", { groups: criticalGroups.length, ...escalation });
    }

    const metricsResult = await exportOperationalMetrics([
      { name: "error_logs_new", value: rows.length, tags: { source: "error-log-alerter" } },
      { name: "error_log_groups_alerted", value: alertable.length, tags: { source: "error-log-alerter" } },
      { name: "error_log_notifications", value: notifiedTotal, tags: { source: "error-log-alerter" } },
    ], requestId);
    if (!metricsResult.exported && metricsResult.reason !== "not_configured") {
      log("warn", "metrics_export_failed", { reason: metricsResult.reason });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        errors: rows.length,
        groups: groups.length,
        alerted_groups: alertable.length,
        notified: notifiedTotal,
        admins: adminIds.length,
        marked,
        requestId,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log("error", "unhandled", { error: msg });
    return new Response(JSON.stringify({ error: msg, requestId }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));