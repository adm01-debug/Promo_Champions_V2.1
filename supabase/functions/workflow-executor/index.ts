import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { errorEnvelope } from "../_shared/http-envelope.ts";
import {
  avaliarCondicao,
  type NoDeWorkflow,
  planejarAcao,
  tipoDoNo,
} from "./passos.ts";

interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
}

interface StepLog {
  nodeId: string;
  label: string;
  status: "ok" | "skipped" | "error";
  detail?: string;
  at: string;
}

Deno.serve(withRequestId('workflow-executor', async (req, ctx) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const requestId = ctx.requestId;
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  let userId: string;
  let userClient: SupabaseClient;
  try {
    const auth = await getUserClient(req);
    userId = auth.userId;
    userClient = auth.client;
  } catch (e) {
    if (e instanceof UnauthorizedError) {
      return errorEnvelope("UNAUTHORIZED", "Sessão inválida ou ausente", { requestId });
    }
    throw e;
  }

  const { workflow_id, input_payload = {} } = await req.json();
  if (!workflow_id) {
    return errorEnvelope("BAD_REQUEST", "workflow_id obrigatório", { requestId });
  }
  const payload = (input_payload ?? {}) as Record<string, unknown>;

  const admin = createClient(SUPABASE_URL, SERVICE_KEY);
  const { data: wf, error: wfErr } = await admin
    .from("workflows")
    // execution_count entra no select porque é incrementado no fim: sem ele o
    // contador de execuções da tela voltava a 1 em cada run.
    .select("id, is_active, nodes, edges, execution_count")
    .eq("id", workflow_id)
    .single();

  if (wfErr || !wf) {
    return errorEnvelope("NOT_FOUND", "Workflow não encontrado", { requestId });
  }
  if (!wf.is_active) {
    return errorEnvelope("BAD_REQUEST", "Workflow inativo", { requestId });
  }

  const nodes = (wf.nodes ?? []) as NoDeWorkflow[];
  const edges = (wf.edges ?? []) as WorkflowEdge[];

  const trigger = nodes.find((n) => tipoDoNo(n) === "trigger");
  if (!trigger) {
    return errorEnvelope("BAD_REQUEST", "Workflow sem nó de trigger — abra o builder e adicione um", {
      requestId,
    });
  }

  // FK salesperson_id → salespeople.id (não auth.users.id): resolve o vendedor
  // do chamador pelo JWT — IDOR prevention, nunca pelo payload. Mesma regra da
  // execute-workflow/index.ts.
  const { data: callerSp } = await admin
    .from("salespeople")
    .select("id")
    .eq("auth_user_id", userId)
    .maybeSingle();
  const salespersonId: string | null = callerSp?.id ?? null;

  const startedAt = Date.now();
  const { data: execRow, error: execErr } = await admin
    .from("workflow_executions")
    .insert({ workflow_id, triggered_by: userId, status: "running", input_payload: payload })
    .select("id")
    .single();
  if (execErr || !execRow) {
    return errorEnvelope("INTERNAL_ERROR", "Não foi possível abrir a execução", { requestId });
  }

  const log: StepLog[] = [];
  const agora = () => new Date().toISOString();
  let acoesOk = 0;
  let acoesPuladas = 0;
  let acoesComErro = 0;

  const visited = new Set<string>();
  const queue: string[] = [trigger.id];
  log.push({
    nodeId: trigger.id,
    label: trigger.data.label ?? "Trigger",
    status: "ok",
    detail: "Trigger disparado",
    at: agora(),
  });

  try {
    while (queue.length) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      for (const edge of edges.filter((e) => e.source === currentId)) {
        const next = nodes.find((n) => n.id === edge.target);
        if (!next) continue;
        const tipo = tipoDoNo(next);
        const label = next.data.label ?? next.id;

        if (tipo === "condition") {
          const r = avaliarCondicao(next.data, payload);
          log.push({ nodeId: next.id, label, status: r.status, detail: r.detalhe, at: agora() });
          if (r.passou) queue.push(next.id);
          continue;
        }

        if (tipo === "action") {
          const plano = planejarAcao({ dados: next.data, payload, salespersonId, agora: Date.now() });

          if (plano.tipo === "nao_executado") {
            if (plano.status === "error") acoesComErro++;
            else acoesPuladas++;
            log.push({ nodeId: next.id, label, status: plano.status, detail: plano.detalhe, at: agora() });
            queue.push(next.id);
            continue;
          }

          // Grava de verdade. Tarefa e atividade pelo client de serviço (motor de
          // automação), mas sempre com o salesperson_id do chamador; mudança de
          // estágio pelo client do usuário, para a RLS de sales continuar valendo.
          let error: { message: string } | null = null;
          if (plano.tipo === "insert") {
            ({ error } = await admin.from(plano.tabela).insert(plano.linha));
          } else {
            // `.select("id")` é o que torna a mudança de estágio verificável:
            // a RLS de `sales` FILTRA linhas, não devolve erro. Sem olhar as
            // linhas afetadas, uma venda que o usuário não pode alterar (ou que
            // não existe) voltava com `error: null` e o passo era marcado "ok"
            // dizendo "Venda movida para o estágio X" — a mesma mentira que
            // esta function existe para não contar.
            const r = await userClient
              .from("sales")
              .update({ stage: plano.stage })
              .eq("id", plano.saleId)
              .select("id");
            error = r.error ??
              ((r.data ?? []).length === 0
                ? { message: `venda ${plano.saleId} não foi alterada: não existe ou a RLS não permite para este usuário` }
                : null);
          }

          if (error) {
            acoesComErro++;
            ctx.log("error", "acao_falhou", { nodeId: next.id, erro: error.message });
            log.push({
              nodeId: next.id,
              label,
              status: "error",
              detail: `Falhou ao gravar: ${error.message}`,
              at: agora(),
            });
          } else {
            acoesOk++;
            log.push({ nodeId: next.id, label, status: "ok", detail: plano.detalhe, at: agora() });
          }
          queue.push(next.id);
          continue;
        }

        // Trigger encadeado ou nó sem tipo reconhecível: segue o grafo, mas não
        // finge que executou nada.
        if (tipo === null) {
          acoesPuladas++;
          log.push({
            nodeId: next.id,
            label,
            status: "skipped",
            detail: "Nó sem tipo reconhecível (trigger/condição/ação) — nada foi executado",
            at: agora(),
          });
        }
        queue.push(next.id);
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erro interno";
    ctx.log("error", "execucao_interrompida", { erro: msg });
    await admin
      .from("workflow_executions")
      .update({
        status: "error",
        step_log: log,
        error_message: msg,
        duration_ms: Date.now() - startedAt,
        finished_at: agora(),
      })
      .eq("id", execRow.id);
    return errorEnvelope("INTERNAL_ERROR", "Execução interrompida", {
      requestId,
      details: { execution_id: execRow.id },
    });
  }

  const status = acoesComErro > 0 ? "error" : acoesPuladas > 0 ? "partial" : "success";
  const resumo = { acoes_executadas: acoesOk, acoes_puladas: acoesPuladas, acoes_com_erro: acoesComErro };
  const duration = Date.now() - startedAt;

  await admin
    .from("workflow_executions")
    .update({
      status,
      step_log: log,
      error_message: acoesComErro > 0 ? `${acoesComErro} ação(ões) não executada(s)` : null,
      duration_ms: duration,
      finished_at: agora(),
    })
    .eq("id", execRow.id);

  await admin
    .from("workflows")
    .update({
      execution_count: (wf.execution_count ?? 0) + 1,
      last_executed_at: agora(),
    })
    .eq("id", workflow_id);

  return new Response(
    JSON.stringify({ execution_id: execRow.id, status, duration_ms: duration, log, resumo }),
    { headers: { ...corsHeaders, "Content-Type": "application/json", "X-Request-Id": requestId } },
  );
}));
