// RESEND-UNAVAILABLE (A-39 / Etapa 034 do plano de QA) — torna visível a
// ausência de RESEND_API_KEY.
//
// Onze functions leem RESEND_API_KEY e, sem o secret configurado,
// "pulavam" o envio em silêncio (200 skipped ou 503 sem ninguém olhar a
// resposta, já que a maioria é chamada por cron/trigger): alerta de SLA de
// lead, risco de churn, acesso negado, venda fechada, meta e saúde de
// webhook não chegavam a ninguém e o sistema não reclamava.
//
// Decisão de produto (docs/qa/04-PLANO.md, Etapa 034): manter o secret
// ausente — ligar o envio real custaria e passaria a mandar e-mail de
// verdade para clientes e colaboradores, decisão que cabe ao dono — e em
// vez disso tornar a ausência visível: grava a ocorrência em
// `edge_call_failures` (mesma tabela que os triggers de banco já usam
// para isso, ver supabase/schema.sql) e dispara um alerta crítico via
// `escalateCriticalAlert`, que não depende do próprio RESEND_API_KEY (o
// canal Slack funciona sem ele).
//
// Nunca lança: é sempre best-effort e não pode atrasar nem derrubar a
// resposta HTTP que a function já decidiu dar (503 / 200 skipped).

import { getServiceClient } from "./auth-client.ts";
import { escalateCriticalAlert } from "./alert-escalation.ts";

/**
 * Só a gravação em `edge_call_failures`, sem escalar alerta — use quando o
 * chamador já escala o mesmo evento por outro caminho (ex.:
 * `winloss-webhook-health-monitor`, que chama `escalateCriticalAlert` para
 * todo alerta de webhook disparado, com ou sem RESEND_API_KEY).
 */
export async function recordEdgeCallFailure(
  functionName: string,
  context: Record<string, unknown>,
): Promise<void> {
  try {
    const supabase = getServiceClient(
      "registra em edge_call_failures a ausencia de RESEND_API_KEY (A-39)",
    );
    const { error } = await supabase.from("edge_call_failures").insert({
      function_name: functionName,
      target_function: "resend",
      context,
      error_message: "RESEND_API_KEY not configured",
    });
    if (error) {
      console.error(`[${functionName}] falha ao gravar edge_call_failures:`, error.message);
    }
  } catch (err) {
    console.error(`[${functionName}] falha ao gravar edge_call_failures:`, err);
  }
}

/**
 * Chame no lugar do "skip" silencioso quando RESEND_API_KEY estiver
 * ausente: grava a ocorrência em `edge_call_failures` e dispara um alerta
 * crítico único (Slack, quando configurado — não depende do Resend).
 */
export async function recordResendUnavailable(
  functionName: string,
  requestId: string,
  context: Record<string, unknown> = {},
): Promise<void> {
  await recordEdgeCallFailure(functionName, context);
  try {
    await escalateCriticalAlert({
      title: "RESEND_API_KEY ausente — e-mail não enviado",
      lines: [
        `Função: ${functionName}`,
        "RESEND_API_KEY não está configurada; o e-mail desta chamada não foi enviado.",
      ],
      runbook: "email-transacional",
      requestId,
      source: functionName,
    });
  } catch (err) {
    console.error(`[${functionName}] falha ao escalar alerta de RESEND_API_KEY ausente:`, err);
  }
}
