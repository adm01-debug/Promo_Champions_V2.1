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

/** Janela em que a repetição vira registro, não novo alerta (D085). */
export const COOLDOWN_MS = 6 * 60 * 60 * 1000;

/**
 * Decide se esta ocorrência abre um alerta novo ou é repetição de uma que já
 * aconteceu dentro do cooldown. Pura de propósito: sem rede, sem Deno.env,
 * testável sem subir runtime (D085).
 */
export function deveAlertar(ultimaOcorrenciaISO: string | null | undefined, agoraMs: number): boolean {
  if (!ultimaOcorrenciaISO) return true;
  const ultima = Date.parse(ultimaOcorrenciaISO);
  if (Number.isNaN(ultima)) return true;
  return agoraMs - ultima >= COOLDOWN_MS;
}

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
 * Grava a ocorrência em `edge_call_failures` e devolve se ela deve abrir
 * alerta agora. A repetição continua registrada (o histórico fica completo),
 * mas não escala de novo dentro do cooldown: sem isso, cada execução de cada
 * uma das 11 functions virava um alerta crítico no Slack (D085).
 */
async function registrarOcorrenciaComCooldown(
  functionName: string,
  context: Record<string, unknown>,
): Promise<boolean> {
  try {
    const supabase = getServiceClient(
      "registra em edge_call_failures a ausencia de RESEND_API_KEY (A-39)",
    );
    const { data: ultimas, error } = await supabase
      .from("edge_call_failures")
      .select("created_at")
      .eq("function_name", functionName)
      .eq("target_function", "resend")
      .order("created_at", { ascending: false })
      .limit(1);
    // Erro na leitura não pode esconder o problema: alerta mesmo assim.
    const ultima = (ultimas?.[0] as { created_at?: string } | undefined)?.created_at ?? null;
    const deveEscalar = error ? true : deveAlertar(ultima, Date.now());

    const { error: erroInsert } = await supabase.from("edge_call_failures").insert({
      function_name: functionName,
      target_function: "resend",
      context: deveEscalar ? context : { ...context, alert_suppressed: true },
      error_message: "RESEND_API_KEY not configured",
    });
    if (erroInsert) {
      console.error(`[${functionName}] falha ao gravar edge_call_failures:`, erroInsert.message);
    }
    return deveEscalar;
  } catch (err) {
    console.error(`[${functionName}] falha ao gravar edge_call_failures:`, err);
    return true;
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
  const deveEscalar = await registrarOcorrenciaComCooldown(functionName, context);
  if (!deveEscalar) {
    console.info(
      `[${functionName}] RESEND_API_KEY ausente já alertado nas últimas ${COOLDOWN_MS / 3600000}h`,
    );
    return;
  }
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
