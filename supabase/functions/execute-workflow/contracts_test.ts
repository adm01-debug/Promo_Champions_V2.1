import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { validateWebhookPayload, WebhookContracts } from "../_shared/webhook-validator.ts";

Deno.test("execute-workflow contract validation - v1", async () => {
  const payload = {
    workflow_id: "721a6a68-6d24-480c-9a46-d5f9922e967a",
    trigger_payload: { key: "value" }
  };
  const result = validateWebhookPayload(WebhookContracts.workflowExecution, payload, "1.0.0");
  assertEquals(result.success, true);
});

Deno.test("execute-workflow contract validation - missing workflow_id", async () => {
  const payload = {
    trigger_payload: { key: "value" }
  };
  const result = validateWebhookPayload(WebhookContracts.workflowExecution, payload, "1.0.0");
  assertEquals(result.success, false);
  assertEquals(result.statusCode, 422);
});

Deno.test("ai-copilot contract validation", async () => {
  const payload = {
    context: { page: "dashboard", extra: "user is on pipeline" },
    action: "page_suggestion"
  };
  const result = validateWebhookPayload(WebhookContracts.aiCopilot, payload, "1.0.0");
  assertEquals(result.success, true);
});

// ─────────────────────────────────────────────────────────────────────────────
// Ações do AutomationBuilder: a tela oferece seis ações e o executor tratava
// três. send_notification, assign_owner e create_call_now_task caíam no `else`
// e eram gravadas como `{status:"skipped", error:"unsupported"}` — o histórico
// mostrava "success" no workflow e nada acontecia no banco.
// ─────────────────────────────────────────────────────────────────────────────

import { assert, assertObjectMatch } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  buildNotificationArgs,
  buildTaskRow,
  CATEGORIAS_DE_NOTIFICACAO,
  PRIORIDADES_DE_NOTIFICACAO,
} from "./actions.ts";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_PRIORITIES,
} from "../_shared/notification-categories.ts";

const VENDEDOR = "11111111-1111-1111-1111-111111111111";
const AUTH_USER = "22222222-2222-2222-2222-222222222222";
const AGORA = Date.parse("2026-12-02T12:00:00.000Z");

Deno.test("create_call_now_task vira agenda_event de ligação urgente e imediata", () => {
  const row = buildTaskRow(
    { title: "LIGAR AGORA", delay_hours: 0 },
    VENDEDOR,
    "venda-1",
    AGORA,
    { event_type: "call", priority: "urgent" },
  );
  // Valores exigidos pelos CHECKs agenda_events_event_type_check e
  // agenda_events_priority_check.
  assertEquals(row.event_type, "call");
  assertEquals(row.priority, "urgent");
  // Sem adiamento: a tarefa é para agora, não para dentro de 24h.
  assertEquals(row.scheduled_at, "2026-12-02T12:00:00.000Z");
});

Deno.test("buildTaskRow sem overrides não muda — workflow-executor usa o mesmo helper", () => {
  const row = buildTaskRow({ title: "Ligar", delay_hours: 2 }, VENDEDOR, "venda-1", AGORA);
  assertEquals(row, {
    salesperson_id: VENDEDOR,
    sale_id: "venda-1",
    title: "Ligar",
    description: "",
    event_type: "task",
    scheduled_at: "2026-12-02T14:00:00.000Z",
  });
  assert(!("priority" in row), "priority não pode aparecer sem override");
});

Deno.test("send_notification nunca aceita o destinatário vindo de params", () => {
  // A RPC public.send_notification é SECURITY DEFINER: chamada pelo service
  // client (auth.uid() nulo) ela grava para qualquer user_id. Se o destinatário
  // viesse de params, um workflow notificaria qualquer usuário do sistema.
  const args = buildNotificationArgs(
    { title: "Lead quente", message: "Cliente abriu a proposta", p_user_id: "invasor", user_id: "invasor" },
    AUTH_USER,
    "venda-1",
  );
  assertEquals(args.p_user_id, AUTH_USER);
  assertObjectMatch(args, {
    p_type: "workflow_action",
    p_title: "Lead quente",
    p_message: "Cliente abriu a proposta",
    p_category: "sales",
    p_priority: "medium",
  });
  assertEquals(args.p_metadata, { sale_id: "venda-1", source: "execute-workflow" });
});

Deno.test("categoria e prioridade inválidas caem no padrão aceito pelos CHECKs", () => {
  const args = buildNotificationArgs(
    { category: "inexistente", priority: "urgentissimo" },
    AUTH_USER,
    null,
  );
  assert(NOTIFICATION_CATEGORIES.includes(args.p_category as never));
  assert(NOTIFICATION_PRIORITIES.includes(args.p_priority as never));
  assertEquals(args.p_category, "sales");
  assertEquals(args.p_priority, "medium");
  // Sem venda no gatilho não há link de ação para montar.
  assert(!("p_action_url" in args), "p_action_url não pode ir sem sale_id");
  assertEquals(args.p_metadata, { sale_id: null, source: "execute-workflow" });
});

Deno.test("categoria e prioridade válidas vindas de params são respeitadas", () => {
  const args = buildNotificationArgs({ category: "team", priority: "high" }, AUTH_USER, "venda-9");
  assertEquals(args.p_category, "team");
  assertEquals(args.p_priority, "high");
  assertEquals(args.p_action_url, "/pipeline");
});

Deno.test("as listas literais de actions.ts batem com _shared/notification-categories.ts", () => {
  // actions.ts é importado pelo vitest, que não resolve `npm:zod@3` — por isso
  // as listas são literais lá. A igualdade fica travada aqui, no lado do Deno.
  assertEquals([...CATEGORIAS_DE_NOTIFICACAO], [...NOTIFICATION_CATEGORIES]);
  assertEquals([...PRIORIDADES_DE_NOTIFICACAO], [...NOTIFICATION_PRIORITIES]);
});

Deno.test("as seis ações da tela têm ramo próprio no executor", async () => {
  const fonte = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  for (const acao of [
    "create_task",
    "log_activity",
    "update_stage",
    "send_notification",
    "assign_owner",
    "create_call_now_task",
  ]) {
    assert(
      fonte.includes(`act.type === "${acao}"`),
      `${acao} precisa de ramo próprio, senão cai no else "unsupported"`,
    );
  }
  // Mesma razão do estágio: a RLS de sales filtra linha em silêncio, então
  // reatribuição sem olhar a linha afetada entraria como "success".
  const update = fonte.indexOf(".update({ salesperson_id: o.salespersonId })");
  assert(update >= 0, "a reatribuição de responsável precisa existir");
  assert(
    fonte.slice(update, update + 200).includes('.select("id")'),
    'sem .select("id") a reatribuição barrada pela RLS passaria como sucesso',
  );
});

Deno.test("'Ligar Agora' vai em lote próprio de agenda_events", async () => {
  // A linha de create_call_now_task leva `priority` a mais que a de
  // create_task. O PostgREST recusa insert em lote com objetos de chaves
  // diferentes, então os dois tipos não podem compartilhar o mesmo array.
  const fonte = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  assert(
    fonte.includes("callTaskRows.push("),
    "create_call_now_task precisa de array próprio, não taskRows",
  );
  assert(
    fonte.includes('callTaskRows.length > 0\n        ? supabase.from("agenda_events").insert(callTaskRows)'),
    "o lote de 'Ligar Agora' precisa do próprio insert em agenda_events",
  );
  assert(
    fonte.includes("err = callTaskRes.error?.message"),
    "o erro do lote de 'Ligar Agora' precisa virar falha da ação",
  );
});
