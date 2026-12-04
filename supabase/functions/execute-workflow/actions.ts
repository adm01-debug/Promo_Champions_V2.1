// Montagem das linhas gravadas pelas ações create_task e log_activity.
// Módulo puro (sem Deno/Supabase) para ser testado também pelo vitest.

// activities.outcome é enum activity_outcome NOT NULL — "completed" não existe
// nele. "connected" é o mesmo default do formulário de atividade
// (src/components/activities/ActivityLogForm.tsx) e do ai-agent-orchestrator.
export const WORKFLOW_ACTIVITY_OUTCOME = "connected";

// salespersonId é salespeople.id (FK de agenda_events e activities), nunca o
// auth.users.id do chamador.
export function buildTaskRow(
  params: Record<string, unknown>,
  salespersonId: string,
  saleId: unknown,
  now: number,
  // Ajuste da ação "Ligar Agora" (create_call_now_task). `event_type` e
  // `priority` precisam passar nos CHECKs `agenda_events_event_type_check`
  // ('reminder','follow_up','meeting','call','task') e
  // `agenda_events_priority_check` ('low','medium','high','urgent').
  // Ausente, o retorno é idêntico ao de antes — `workflow-executor/passos.ts`
  // importa este mesmo helper e não pode mudar de comportamento.
  overrides?: { event_type?: string; priority?: string },
): Record<string, unknown> {
  return {
    salesperson_id: salespersonId,
    sale_id: saleId ?? null,
    title: String(params.title ?? "Tarefa automatizada"),
    description: String(params.description ?? ""),
    event_type: "task",
    scheduled_at: new Date(now + Number(params.delay_hours ?? 24) * 3600_000).toISOString(),
    ...(overrides ?? {}),
  };
}

export function buildActivityRow(
  params: Record<string, unknown>,
  salespersonId: string,
  saleId: unknown,
): Record<string, unknown> {
  return {
    salesperson_id: salespersonId,
    sale_id: saleId ?? null,
    activity_type: String(params.activity_type ?? "note"),
    outcome: WORKFLOW_ACTIVITY_OUTCOME,
    notes: String(params.notes ?? "Automação executada"),
  };
}

// ── Notificação ────────────────────────────────────────────────────────────
// `public.notifications` tem CHECK em `category` e `priority`: valor fora das
// listas derruba o INSERT dentro da RPC `send_notification` com
// `notifications_category_check` / `notifications_priority_check`.
//
// As listas abaixo são literais de propósito. A fonte canônica é
// `../_shared/notification-categories.ts`, mas aquele módulo importa
// `npm:zod@3` e este aqui é carregado pelo vitest (que não resolve
// especificador `npm:`) através de `src/hooks/automation/executeWorkflowActions.test.ts`
// e de `workflow-executor/passos.ts`. A igualdade entre as duas cópias fica
// travada no lado do Deno, em `./acoes_test.ts`.
export const CATEGORIAS_DE_NOTIFICACAO = [
  "general",
  "sales",
  "goals",
  "gamification",
  "security",
  "system",
  "team",
  "ai",
  "approval",
] as const;

export const PRIORIDADES_DE_NOTIFICACAO = ["low", "medium", "high", "critical"] as const;

export const CATEGORIA_DE_NOTIFICACAO_PADRAO = "sales";
export const PRIORIDADE_DE_NOTIFICACAO_PADRAO = "medium";

export interface ArgsDeNotificacao {
  p_user_id: string;
  p_type: string;
  p_title: string;
  p_message: string;
  p_category: string;
  p_priority: string;
  p_metadata: Record<string, unknown>;
  p_action_url?: string;
  p_action_label?: string;
}

// Argumentos da RPC `public.send_notification` (SECURITY DEFINER). O
// destinatário NUNCA vem de `params`: chamada pelo service client
// (`auth.uid()` nulo) a RPC grava para qualquer `user_id`, então quem recebe é
// resolvido no servidor — ver o bloco de `notifyAuthUserId` em index.ts.
export function buildNotificationArgs(
  params: Record<string, unknown>,
  recipientAuthUserId: string,
  saleId: unknown,
): ArgsDeNotificacao {
  const categoria = String(params.category ?? "");
  const prioridade = String(params.priority ?? "");
  const args: ArgsDeNotificacao = {
    p_user_id: recipientAuthUserId,
    p_type: String(params.type ?? "workflow_action"),
    p_title: String(params.title ?? "Automação executada"),
    p_message: String(params.message ?? params.description ?? ""),
    p_category: (CATEGORIAS_DE_NOTIFICACAO as readonly string[]).includes(categoria)
      ? categoria
      : CATEGORIA_DE_NOTIFICACAO_PADRAO,
    p_priority: (PRIORIDADES_DE_NOTIFICACAO as readonly string[]).includes(prioridade)
      ? prioridade
      : PRIORIDADE_DE_NOTIFICACAO_PADRAO,
    p_metadata: { sale_id: saleId ?? null, source: "execute-workflow" },
  };
  // Os tipos gerados declaram `p_action_url`/`p_action_label` como string
  // opcional (src/integrations/supabase/types.ts:25918-25919): sem venda no
  // gatilho a chave fica de fora, em vez de ir `null`.
  if (saleId) {
    args.p_action_url = "/pipeline";
    args.p_action_label = "Abrir pipeline";
  }
  return args;
}
