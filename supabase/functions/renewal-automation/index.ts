import { getCorsHeaders } from "../_shared/cors.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { chunkedIn } from "../_shared/chunked-in.ts";
import { partitionNotificationBatch } from "../_shared/notification-categories.ts";
import { toBusinessDate } from "../_shared/business-date.ts";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { errorEnvelope } from "../_shared/http-envelope.ts";

interface RenewalRow {
  id: string;
  account_id: string;
  contract_value: number;
  renewal_date: string;
  status: string;
  auto_renew: boolean;
  owner_salesperson_id: string | null;
}

Deno.serve(withRequestId("renewal-automation", async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Chamada de usuario (admin/manager) OU do pg_cron (X-Cron-Secret /
    // service_role), que roda sem JWT de usuario.
    // Bypass de RLS necessario: automacao de renovacoes cobre contratos e owners de toda a equipe.
    const serviceClient = getServiceClient(
      "automacao de renovacoes cobre contratos e owners de toda a equipe",
    );
    const isCronCall = await isAuthorizedCronRequest(req, async () => {
      const { data, error } = await serviceClient
        .from("_internal_secrets")
        .select("value")
        .eq("key", "coaching_cron_secret")
        .maybeSingle();
      if (error) throw error;
      return (data as { value?: string | null } | null)?.value;
    });
    if (!isCronCall) {
      let caller;
      try {
        caller = await getUserClient(req);
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          return errorEnvelope("UNAUTHORIZED", "unauthorized", { requestId: ctx.requestId });
        }
        throw error;
      }
      const { data: isPrivileged, error: roleError } = await caller.client.rpc(
        "is_admin_or_manager" as never,
        { _user_id: caller.userId } as never,
      );
      if (roleError) throw roleError;
      if (!isPrivileged) {
        return errorEnvelope("FORBIDDEN", "forbidden", { requestId: ctx.requestId });
      }
    }
    const supabase = serviceClient;

    // 1) Atualiza status via RPC
    const { data: riskUpdated } = await supabase.rpc("detect_renewal_risks");

    // 2) Carrega renovações nos próximos 90 dias
    const today = new Date();
    const horizon = toBusinessDate(today.getTime() + 90 * 86400000);
    const { data: rows } = await supabase
      .from("renewals")
      .select("id, account_id, contract_value, renewal_date, status, auto_renew, owner_salesperson_id")
      .lte("renewal_date", horizon)
      .gte("renewal_date", toBusinessDate(today))
      .in("status", ["upcoming", "at_risk"])
      .limit(1000);

    const renewals = (rows ?? []) as RenewalRow[];
    const buckets = { d90: 0, d60: 0, d30: 0, d7: 0 };
    let tasksCreated = 0;
    let notificationsCreated = 0;

    // Batch-load recent renewal tasks to avoid N+1 per renewal
    const cutoff5d = new Date(today.getTime() - 5 * 86400000).toISOString();
    const ownerIds = [...new Set(renewals.map(r => r.owner_salesperson_id).filter(Boolean))] as string[];
    const recentTasks = ownerIds.length
      ? await chunkedIn<{ salesperson_id: string; title: string }>(
          ownerIds,
          (chunk) => supabase
            .from("tasks")
            .select("salesperson_id, title")
            .in("salesperson_id", chunk)
            .ilike("title", "Renovação em%")
            .gte("created_at", cutoff5d),
          { parallel: true, label: "renewal-automation.recent-tasks" },
        )
      : [];

    // Index: "salesperson_id:bucket" → true if task already exists
    const existingTaskKeys = new Set(
      recentTasks.map((t) => {
        const m = t.title?.match(/^Renovação em (\d+)d/);
        return m ? `${t.salesperson_id}:${m[1]}` : null;
      }).filter(Boolean) as string[]
    );

    // notifications.user_id é o id de login; owner_salesperson_id é o id de vendedor.
    const owners = await chunkedIn<{ id: string; auth_user_id: string | null }>(
      ownerIds,
      (chunk) => supabase.from("salespeople").select("id, auth_user_id").in("id", chunk),
      { parallel: true, label: "renewal-automation.owners" },
    );
    const loginDoVendedor = new Map(owners.map((o) => [o.id, o.auth_user_id]));

    // Batch notifications and tasks — no N+1 inserts inside loop
    const notifRows: Array<Record<string, unknown>> = [];
    const taskRows: Array<Record<string, unknown>> = [];

    for (const r of renewals) {
      const days = Math.floor((new Date(r.renewal_date).getTime() - today.getTime()) / 86400000);
      let bucket: 7 | 30 | 60 | 90 | null = null;
      if (days <= 7) { bucket = 7; buckets.d7++; }
      else if (days <= 30) { bucket = 30; buckets.d30++; }
      else if (days <= 60) { bucket = 60; buckets.d60++; }
      else if (days <= 90) { bucket = 90; buckets.d90++; }
      if (bucket === null || !r.owner_salesperson_id) continue;

      const dueDate = toBusinessDate(today.getTime() + Math.min(bucket, 7) * 86400000);
      const title = `Renovação em ${bucket}d — ${r.contract_value > 0 ? `R$ ${Number(r.contract_value).toLocaleString("pt-BR")}` : "contrato"}`;
      const taskKey = `${r.owner_salesperson_id}:${bucket}`;

      if (!existingTaskKeys.has(taskKey)) {
        taskRows.push({
          salesperson_id: r.owner_salesperson_id,
          title,
          description: `Renovação automática (account: ${r.account_id}). Status: ${r.status}.`,
          priority: bucket <= 30 ? "high" : "medium",
          status: "pending",
          due_date: dueDate,
        });
        existingTaskKeys.add(taskKey); // prevent duplicates within same run
      }

      const authUserId = loginDoVendedor.get(r.owner_salesperson_id);
      if (!authUserId) continue; // sem login não há sino; a tarefa já foi montada acima

      notifRows.push({
        user_id: authUserId,
        type: bucket <= 30 ? "renewal_urgent" : "renewal_upcoming",
        category: "sales",
        priority: bucket <= 30 ? "high" : "medium",
        title: `Renovação ${bucket}d`,
        message: `Conta tem renovação em ${days} dias. Valor: R$ ${Number(r.contract_value).toLocaleString("pt-BR")}`,
        action_url: `/customer-success-360`,
        action_label: "Abrir CS 360",
        metadata: { renewal_id: r.id, account_id: r.account_id, bucket },
      });
    }

    // Single batch insert for tasks
    if (taskRows.length > 0) {
      const { error: tErr } = await supabase.from("tasks").insert(taskRows);
      if (!tErr) tasksCreated = taskRows.length;
      else console.error("tasks batch insert error:", tErr);
    }

    // A função roda todo dia: não repete o aviso da mesma renovação na mesma
    // faixa (lido também conta). Se a consulta falhar, lança e nada é inserido.
    // O PostgREST corta em 1000 linhas por resposta: lê todas as páginas.
    const sent = await chunkedIn<{ user_id: string; metadata: { renewal_id: string; bucket: number } }>(
      notifRows.map((n) => (n.metadata as { renewal_id: string }).renewal_id),
      async (chunk) => {
        const data = [];
        for (let from = 0; ; from += 1000) {
          const page = await supabase
            .from("notifications")
            .select("user_id, metadata")
            .in("type", ["renewal_urgent", "renewal_upcoming"])
            .in("metadata->>renewal_id", chunk)
            .order("id")
            .range(from, from + 999);
          if (page.error) return page;
          data.push(...page.data);
          if (page.data.length < 1000) return { data, error: null };
        }
      },
      { label: "renewal-automation.sent-notifications" },
    );
    const sentKeys = new Set(sent.map((n) => `${n.user_id}:${n.metadata.renewal_id}:${n.metadata.bucket}`));
    const newRows = notifRows.filter((n) => {
      const m = n.metadata as { renewal_id: string; bucket: number };
      return !sentKeys.has(`${n.user_id}:${m.renewal_id}:${m.bucket}`);
    });

    // Batch insert all notifications in one query — com partition guard
    if (newRows.length > 0) {
      const { valid, invalid } = partitionNotificationBatch(newRows);
      if (invalid.length > 0) {
        console.warn("[renewal-automation] notifications_invalid", { count: invalid.length, samples: invalid.slice(0, 3).map(i => i.reason) });
      }
      if (valid.length > 0) {
        const { error: nErr } = await supabase.from("notifications").insert(valid);
        if (!nErr) notificationsCreated = valid.length;
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        risk_updated: riskUpdated ?? 0,
        renewals_inspected: renewals.length,
        buckets,
        tasks_created: tasksCreated,
        notifications_created: notificationsCreated,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error('renewal-automation error:', err);
    return errorEnvelope("INTERNAL_ERROR", err instanceof Error ? err.message : "unknown", {
      requestId: ctx.requestId,
    });
  }
}));
