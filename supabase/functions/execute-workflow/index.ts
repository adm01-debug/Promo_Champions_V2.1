import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { validateWebhookPayload, WebhookContracts } from "../_shared/webhook-validator.ts";
import { getUserClient, getServiceClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { buildActivityRow, buildNotificationArgs, buildTaskRow } from "./actions.ts";

interface ActionDef {
  type:
    | "create_task"
    | "send_notification"
    | "update_stage"
    | "log_activity"
    | "assign_owner"
    | "create_call_now_task";
  params: Record<string, unknown>;
}

interface ConditionDef {
  field: string;
  operator: "eq" | "neq" | "gt" | "lt" | "contains";
  value: unknown;
}

const evaluateCondition = (payload: Record<string, unknown>, cond: ConditionDef): boolean => {
  const v = payload[cond.field];
  switch (cond.operator) {
    case "eq": return v === cond.value;
    case "neq": return v !== cond.value;
    case "gt": return typeof v === "number" && typeof cond.value === "number" && v > cond.value;
    case "lt": return typeof v === "number" && typeof cond.value === "number" && v < cond.value;
    case "contains": return typeof v === "string" && typeof cond.value === "string" && v.includes(cond.value);
    default: return false;
  }
};

Deno.serve(withRequestId('execute-workflow', async (req, _ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // ── Authentication ────────────────────────────────────────────────────
  // Require a valid user JWT so that workflow execution is scoped to an
  // authenticated user. The caller's user_id is used to scope any created
  // tasks/activities — trigger_payload.salesperson_id is NOT trusted.
  let callerUserId: string;
  // callerClient usa o JWT do chamador; RLS de sales recusa o update se a venda nao pertencer ao usuario.
  let callerClient: Awaited<ReturnType<typeof getUserClient>>["client"];
  try {
    const ctx = await getUserClient(req);
    callerUserId = ctx.userId;
    callerClient = ctx.client;
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: " + e.message }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    throw e;
  }

  try {
    const rawBody = await req.json();
    
    // Contract validation
    const validation = validateWebhookPayload(WebhookContracts.workflowExecution, rawBody, "1.0.0");
    if (!validation.success) {
      console.error(`[Contract Violation] Workflow execution failed validation: ${validation.error}`);
      return new Response(
        JSON.stringify({ error: validation.error, contract_version: validation.contract_version }),
        { status: validation.statusCode, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { workflow_id, trigger_payload } = validation.data;

    // Service client for workflow reads and audit writes (RLS bypass legitimate
    // for automation engine — user scoping enforced via callerUserId above).
    const supabase = getServiceClient("automation workflow engine reads and run-log writes");

    const startedAt = Date.now();
    const { data: workflow, error: wErr } = await supabase
      .from("automation_workflows")
      .select("id, conditions, actions, run_count")
      .eq("id", workflow_id)
      .eq("is_active", true)
      .maybeSingle();

    if (wErr || !workflow) {
      return new Response(JSON.stringify({ error: "Workflow not found or inactive" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const conditions = (workflow.conditions as ConditionDef[]) || [];
    const allConditionsMet = conditions.every((c) => evaluateCondition(trigger_payload, c));

    const executed: Array<{ action: string; status: string; result?: unknown; error?: string }> = [];

    if (!allConditionsMet) {
      await supabase.from("automation_runs").insert({
        workflow_id,
        status: "skipped",
        trigger_payload,
        actions_executed: [],
        duration_ms: Date.now() - startedAt,
        completed_at: new Date().toISOString(),
      });
      return new Response(JSON.stringify({ skipped: true, reason: "conditions_not_met" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const actions = (workflow.actions as ActionDef[]) || [];
    let hasFailure = false;

    // Collect same-type action rows to batch insert, then execute all types in parallel
    const taskRows: Array<Record<string, unknown>> = [];
    const activityRows: Array<Record<string, unknown>> = [];
    const stageUpdates: Array<{ stage: string }> = [];
    // Lote próprio para "Ligar Agora": a linha dela leva `priority` a mais, e o
    // PostgREST recusa insert em lote com objetos de chaves diferentes.
    const callTaskRows: Array<Record<string, unknown>> = [];
    const notificationArgs: Array<ReturnType<typeof buildNotificationArgs>> = [];
    const ownerUpdates: Array<{ salespersonId: string }> = [];
    const executedMap: Array<{ index: number; action: string; status: string; error?: string }> = [];

    // FK salesperson_id → salespeople.id (não auth.users.id): resolve o
    // vendedor do chamador pelo JWT — IDOR prevention, nunca pelo payload.
    const { data: callerSp } = await supabase
      .from("salespeople")
      .select("id")
      .eq("auth_user_id", callerUserId)
      .maybeSingle();
    const callerSalespersonId: string | null = callerSp?.id ?? null;

    // Destinatário de `send_notification`: resolvido no servidor, nunca por
    // params. A RPC `send_notification` é SECURITY DEFINER e, chamada pelo
    // service client (`auth.uid()` nulo), grava para QUALQUER user_id — então
    // params não pode escolher quem recebe. A venda é lida com `callerClient`
    // (JWT do chamador) de propósito: um `sale_id` fora do escopo do usuário
    // devolve zero linha e cai no fallback do próprio chamador, fechando o
    // IDOR pelo sale_id.
    let notifyAuthUserId: string = callerUserId;
    if (actions.some((a) => a.type === "send_notification") && trigger_payload.sale_id) {
      const { data: venda } = await callerClient
        .from("sales")
        .select("salesperson_id")
        .eq("id", trigger_payload.sale_id)
        .maybeSingle();
      const donoDaVenda = venda?.salesperson_id as string | null | undefined;
      if (donoDaVenda) {
        const { data: dono } = await callerClient
          .from("salespeople")
          .select("auth_user_id")
          .eq("id", donoDaVenda)
          .maybeSingle();
        if (dono?.auth_user_id) notifyAuthUserId = String(dono.auth_user_id);
      }
    }

    for (let i = 0; i < actions.length; i++) {
      const act = actions[i];
      if (
        (act.type === "create_task" ||
          act.type === "log_activity" ||
          act.type === "create_call_now_task") &&
        !callerSalespersonId
      ) {
        hasFailure = true;
        executed.push({ action: act.type, status: "failed", error: "salesperson_not_found" });
      } else if (act.type === "create_task" && callerSalespersonId) {
        taskRows.push(buildTaskRow(act.params, callerSalespersonId, trigger_payload.sale_id, Date.now()));
        executedMap.push({ index: i, action: act.type, status: "pending" });
      } else if (act.type === "log_activity" && callerSalespersonId) {
        activityRows.push(buildActivityRow(act.params, callerSalespersonId, trigger_payload.sale_id));
        executedMap.push({ index: i, action: act.type, status: "pending" });
      } else if (act.type === "update_stage" && trigger_payload.sale_id) {
        stageUpdates.push({ stage: String(act.params.stage) });
        executedMap.push({ index: i, action: act.type, status: "pending" });
      } else if (act.type === "update_stage") {
        // Sem `sale_id` no gatilho não há venda para mover. Antes caía no
        // `else` abaixo e o histórico dizia "unsupported", como se a ação não
        // existisse no executor.
        hasFailure = true;
        executed.push({
          action: act.type,
          status: "failed",
          error: "update_stage_sem_sale_id: escolha a venda ao executar o workflow",
        });
      } else if (act.type === "create_call_now_task" && callerSalespersonId) {
        // "Ligar Agora": mesma linha de `agenda_events` da tarefa comum, com
        // event_type 'call', priority 'urgent' e sem adiamento — o sentido da
        // ação é ligar no instante do gatilho (src/hooks/useWorkflowRules.ts).
        callTaskRows.push(
          buildTaskRow(
            { ...act.params, delay_hours: 0 },
            callerSalespersonId,
            trigger_payload.sale_id,
            Date.now(),
            { event_type: "call", priority: "urgent" },
          ),
        );
        executedMap.push({ index: i, action: act.type, status: "pending" });
      } else if (act.type === "send_notification") {
        notificationArgs.push(
          buildNotificationArgs(act.params, notifyAuthUserId, trigger_payload.sale_id),
        );
        executedMap.push({ index: i, action: act.type, status: "pending" });
      } else if (act.type === "assign_owner") {
        const alvo = act.params.salesperson_id;
        if (!trigger_payload.sale_id) {
          hasFailure = true;
          executed.push({
            action: act.type,
            status: "failed",
            error: "assign_owner_sem_sale_id: escolha a venda ao executar o workflow",
          });
        } else if (typeof alvo !== "string" || alvo.length === 0) {
          hasFailure = true;
          executed.push({
            action: act.type,
            status: "failed",
            error: "assign_owner_sem_salesperson_id: configure o vendedor de destino na ação",
          });
        } else {
          ownerUpdates.push({ salespersonId: alvo });
          executedMap.push({ index: i, action: act.type, status: "pending" });
        }
      } else {
        executed.push({ action: act.type, status: "skipped", error: "unsupported" });
      }
    }

    // Batch inserts + parallel execution across all action types
    const [taskRes, activityRes, ...stageResults] = await Promise.all([
      taskRows.length > 0 ? supabase.from("agenda_events").insert(taskRows) : Promise.resolve({ error: null }),
      activityRows.length > 0 ? supabase.from("activities").insert(activityRows) : Promise.resolve({ error: null }),
      // `.select("id")` é o que torna a mudança de estágio verificável: a RLS
      // de `sales` FILTRA linhas, não devolve erro. Sem olhar as linhas
      // afetadas, uma venda que o chamador não pode alterar voltava com
      // `error: null` e entrava no histórico como `status: "success"`.
      ...stageUpdates.map((u) =>
        trigger_payload.sale_id
          ? callerClient.from("sales").update({ stage: u.stage }).eq("id", trigger_payload.sale_id).select("id")
          : Promise.resolve({ error: null, data: [] })
      ),
    ]);

    // Notificações e reatribuições de responsável. Grupos separados do
    // Promise.all acima para não entrar no `...stageResults`, mas disparados
    // em paralelo entre si.
    const [notificationResults, ownerResults, callTaskRes] = await Promise.all([
      // Service client: a notificação pode ser para o dono da venda, e a RLS
      // de `notifications` não deixa o chamador inserir linha de outro user.
      Promise.all(notificationArgs.map((args) => supabase.rpc("send_notification", args))),
      // `.select("id")` pelo mesmo motivo do estágio: a RLS de `sales` filtra
      // linha em silêncio quando a venda não é do chamador.
      Promise.all(
        ownerUpdates.map((o) =>
          callerClient
            .from("sales")
            .update({ salesperson_id: o.salespersonId })
            .eq("id", trigger_payload.sale_id)
            .select("id")
        ),
      ),
      callTaskRows.length > 0
        ? supabase.from("agenda_events").insert(callTaskRows)
        : Promise.resolve({ error: null }),
    ]);

    // Resolve execution results
    let taskIdx = 0, actIdx = 0, stageIdx = 0, notifIdx = 0, ownerIdx = 0;
    for (const em of executedMap) {
      let err: string | undefined;
      if (em.action === "create_task") { err = taskRes.error?.message; taskIdx++; }
      else if (em.action === "create_call_now_task") { err = callTaskRes.error?.message; }
      else if (em.action === "log_activity") { err = activityRes.error?.message; actIdx++; }
      else if (em.action === "update_stage") {
        const r = stageResults[stageIdx];
        err = r?.error?.message ??
          (((r as { data?: unknown[] } | undefined)?.data ?? []).length === 0
            ? `venda ${String(trigger_payload.sale_id)} não foi alterada: não existe ou a RLS não permite para este usuário`
            : undefined);
        stageIdx++;
      }
      else if (em.action === "send_notification") {
        err = notificationResults[notifIdx]?.error?.message;
        notifIdx++;
      }
      else if (em.action === "assign_owner") {
        const r = ownerResults[ownerIdx];
        // A RLS de `sales` falha de dois modos diferentes no UPDATE: o
        // WITH CHECK da policy "Salespeople can update their own sales"
        // LEVANTA 42501 quando o vendedor tenta passar a venda dele para
        // outra pessoa; o USING filtra em silêncio (zero linha) quando a
        // venda não é dele. Os dois precisam de mensagem própria.
        if (r?.error) {
          err = "reatribuição recusada pela RLS: trocar o responsável de uma venda exige perfil admin ou gestor";
        } else if ((((r as { data?: unknown[] } | undefined)?.data) ?? []).length === 0) {
          err = `venda ${String(trigger_payload.sale_id)} não foi reatribuída: não existe ou está fora do escopo deste usuário`;
        }
        ownerIdx++;
      }
      if (err) { hasFailure = true; executed.push({ action: em.action, status: "failed", error: err }); }
      else executed.push({ action: em.action, status: "success" });
    }

    const finalStatus = hasFailure ? "partial" : "success";

    await supabase.from("automation_runs").insert({
      workflow_id,
      status: finalStatus,
      trigger_payload,
      actions_executed: executed,
      duration_ms: Date.now() - startedAt,
      completed_at: new Date().toISOString(),
    });

    await supabase
      .from("automation_workflows")
      .update({ run_count: (workflow.run_count ?? 0) + 1, last_run_at: new Date().toISOString() })
      .eq("id", workflow_id);

    return new Response(JSON.stringify({ status: finalStatus, executed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error('execute-workflow error:', e);
    return new Response(JSON.stringify({ error: String((e as Error).message) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
