// ALERT-ESCAL — Escalação de alertas operacionais críticos para canais externos.
//
// Quando um alerta tem severity=critical e um canal externo está configurado,
// além do fluxo interno (notifications/email aos admins) o alerta vai para:
//   • Slack via SLACK_ALERT_WEBHOOK_URL (canal dedicado de escalação — não
//     confundir com SLACK_WEBHOOK_URL, canal operacional já usado pelos
//     alertas existentes);
//   • Email via Resend (RESEND_API_KEY) para ALERT_ESCALATION_EMAIL
//     (fallback 1: ADMIN_NOTIFICATION_EMAIL; fallback 2: os e-mails dos
//     usuarios com papel admin, lidos do banco — ver resolveAlertRecipients).
//
// O fallback para o banco existe porque, em producao, nem
// ALERT_ESCALATION_EMAIL nem ADMIN_NOTIFICATION_EMAIL estavam configurados:
// o RESEND_API_KEY estava la, mas sem destinatario a escalacao por e-mail
// ficava "skipped" em silencio e nenhum alerta critico chegava a ninguem.
//
// Remetente Resend: ALERT_FROM_EMAIL deve apontar para um remetente do domínio
// verificado no Resend (ex.: "Alertas <alertas@promobrindes.com.br>"). NÃO há
// remetente de reserva: `onboarding@resend.dev` SÓ entrega no próprio email da
// conta Resend, então usá-lo como padrão fazia o alerta critico "sair" com
// sucesso e nunca chegar a ninguem. Sem a env a funcao falha explicitamente —
// documentado em docs/runbooks/alertas-operacionais.md.
//
// Toda mensagem escalada leva o link do runbook correspondente (RUNBOOK_URLS)
// e o trace_id da request para correlação.

import { fetchWithTimeout } from "./fetch-with-timeout.ts";
import { traceIdFromRequestId } from "./trace.ts";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const RUNBOOK_BASE =
  "https://github.com/adm01-debug/Promo_Champions_V2.1/blob/main/docs/runbooks";

/** Slugs válidos → URL pública do runbook no repo (docs/runbooks/<slug>.md). */
export function runbookUrl(slug: string): string {
  return `${RUNBOOK_BASE}/${slug}.md`;
}

/**
 * Remetente dos emails de alerta — obrigatoriamente de um dominio verificado
 * no Resend (env ALERT_FROM_EMAIL).
 *
 * Lanca quando a env nao existe, de proposito: o valor de reserva antigo
 * (`onboarding@resend.dev`) so entrega ao email da propria conta Resend, ou
 * seja, o alerta era marcado como enviado e nao chegava a ninguem. Todos os
 * chamadores tratam a falha no mesmo try/catch do envio, entao a escalacao
 * fica registrada como falha em vez de falso sucesso.
 */
export function alertFromEmail(): string {
  const from = Deno.env.get("ALERT_FROM_EMAIL")?.trim();
  if (!from) {
    throw new Error(
      "ALERT_FROM_EMAIL nao configurado: o remetente de reserva onboarding@resend.dev " +
        "so entrega ao email da propria conta Resend. Configure um remetente de dominio " +
        "verificado (ex.: \"Alertas <alertas@promobrindes.com.br>\").",
    );
  }
  return from;
}

/**
 * Destinatarios da escalacao por e-mail, em ordem de preferencia:
 *   1. ALERT_ESCALATION_EMAIL
 *   2. ADMIN_NOTIFICATION_EMAIL
 *   3. e-mails dos usuarios com papel `admin` (user_roles -> salespeople)
 *
 * O passo 3 usa PostgREST com a service_role (auto-injetada em toda edge
 * function), entao nao exige secret novo. O resultado fica em cache no isolate
 * por 5 min, com a chave na URL do projeto, para nao consultar o banco em cada
 * alerta.
 *
 * Resultado VAZIO (ou falha de rede) nao e cacheado de proposito: cachear
 * ausencia de destinatario silenciaria a escalacao por 5 min justamente quando
 * o banco teve um soluco, que e quando o alerta mais importa.
 */
let recipientCache: { at: number; url: string; emails: string[] } | null = null;
const RECIPIENT_TTL_MS = 5 * 60 * 1000;

export async function resolveAlertRecipients(): Promise<string[]> {
  const explicit = Deno.env.get("ALERT_ESCALATION_EMAIL") ??
    Deno.env.get("ADMIN_NOTIFICATION_EMAIL");
  if (explicit) {
    return explicit.split(",").map((e) => e.trim()).filter(Boolean);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return [];

  const now = Date.now();
  if (
    recipientCache &&
    recipientCache.url === url &&
    now - recipientCache.at < RECIPIENT_TTL_MS
  ) {
    return recipientCache.emails;
  }

  const base = url.replace(/\/$/, "");
  const headers = { apikey: key, Authorization: `Bearer ${key}` };

  try {
    const rolesRes = await fetchWithTimeout(
      `${base}/rest/v1/user_roles?role=eq.admin&select=user_id`,
      { headers },
      6_000,
    );
    if (!rolesRes.ok) return [];
    const roles = await rolesRes.json() as Array<{ user_id?: string }>;
    const ids = roles.map((r) => r.user_id).filter(Boolean) as string[];
    if (!ids.length) return [];

    const inList = ids.map((id) => `"${id}"`).join(",");
    const spRes = await fetchWithTimeout(
      `${base}/rest/v1/salespeople?auth_user_id=in.(${inList})&email=not.is.null&select=email`,
      { headers },
      6_000,
    );
    if (!spRes.ok) return [];
    const people = await spRes.json() as Array<{ email?: string | null }>;
    const emails = [
      ...new Set(people.map((p) => p.email).filter(Boolean) as string[]),
    ];

    // Só cacheia sucesso com destinatário — ver nota acima.
    if (emails.length) recipientCache = { at: now, url, emails };
    return emails;
  } catch {
    return [];
  }
}

export interface EscalationInput {
  /** Título curto do alerta (ex.: "WAL Health — lag de replicação"). */
  title: string;
  /** Linhas de detalhe (já mascaradas, sem PII/segredos). */
  lines: string[];
  /** Slug do runbook em docs/runbooks/<slug>.md (ex.: "wal-health"). */
  runbook: string;
  /** request-id da execução (correlação com logs). */
  requestId: string;
  /** Origem (nome da edge function). */
  source: string;
}

export interface EscalationResult {
  slack: "sent" | "skipped" | "failed";
  email: "sent" | "skipped" | "failed";
  /** Quantos destinatarios receberam o e-mail (0 quando skipped/failed). */
  emailRecipients?: number;
}

async function postSlackEscalation(webhook: string, text: string): Promise<void> {
  const res = await fetchWithTimeout(
    webhook,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    },
    8_000,
  );
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`slack ${res.status}: ${body.slice(0, 200)}`);
  }
}

async function sendResendEscalation(
  apiKey: string,
  to: string[],
  subject: string,
  html: string,
): Promise<void> {
  const res = await fetchWithTimeout(
    RESEND_ENDPOINT,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: alertFromEmail(), to, subject, html }),
    },
    8_000,
  );
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`resend ${res.status}: ${body.slice(0, 200)}`);
  }
}

/**
 * Escala um alerta crítico para os canais externos configurados.
 * No-op silencioso quando nenhum canal está configurado — nunca lança;
 * falhas aparecem no resultado para o caller logar.
 */
export async function escalateCriticalAlert(input: EscalationInput): Promise<EscalationResult> {
  const result: EscalationResult = { slack: "skipped", email: "skipped" };
  const runbook = runbookUrl(input.runbook);
  const traceId = traceIdFromRequestId(input.requestId);
  const detail = input.lines.join("\n");

  const slackWebhook = Deno.env.get("SLACK_ALERT_WEBHOOK_URL");
  if (slackWebhook) {
    const text =
      `:rotating_light: *[CRITICAL] ${input.title}*\n` +
      `${detail}\n\n` +
      `Runbook: ${runbook}\n_fonte: ${input.source} • trace: ${traceId}_`;
    try {
      await postSlackEscalation(slackWebhook, text);
      result.slack = "sent";
    } catch {
      result.slack = "failed";
    }
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const to = resendKey ? await resolveAlertRecipients() : [];
  if (resendKey && to.length) {
    const items = input.lines.map((l) => `<li>${l}</li>`).join("");
    const html =
      `<h2>🚨 ${input.title}</h2><ul>${items}</ul>` +
      `<p><strong>Runbook:</strong> <a href="${runbook}">${runbook}</a></p>` +
      `<p><small>fonte: ${input.source} • trace: ${traceId} • request: ${input.requestId}</small></p>`;
    try {
      await sendResendEscalation(resendKey, to, `[CRÍTICO] ${input.title}`, html);
      result.email = "sent";
      result.emailRecipients = to.length;
    } catch {
      result.email = "failed";
    }
  }

  return result;
}
