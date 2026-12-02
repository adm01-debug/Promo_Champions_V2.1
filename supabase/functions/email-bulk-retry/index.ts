import { createClient } from "npm:@supabase/supabase-js@2.49.4";

import { getCorsHeaders } from "../_shared/cors.ts";
import { getUserClient, UnauthorizedError } from "../_shared/auth-client.ts";
import { isAuthorizedCronRequest } from "../_shared/cron-request-auth.ts";
import { decideRetry, type RetryableDraft } from "../_shared/retry-policy.ts";
import { filterOptedOut } from "../_shared/unsubscribe.ts";
import { sendTransactionalEmail } from "../_shared/transactional-email-sender.ts";
import { resolveThrottle, SendPacer } from "../_shared/send-pacer.ts";
import { withRequestId } from "../_shared/request-id.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

/** Teto de rascunhos avaliados por execução — protege o tempo de resposta. */
const SCAN_LIMIT = 500;

interface DraftRow extends RetryableDraft {
  job_id: string;
  recipient_email: string | null;
  subject: string;
  body: string;
}

async function isAdminOrManagerRequest(req: Request): Promise<boolean> {
  const caller = await getUserClient(req);
  const { data, error } = await caller.client.rpc(
    "is_admin_or_manager" as never,
    {
      _user_id: caller.userId,
    } as never,
  );
  if (error) throw error;
  return Boolean(data);
}

Deno.serve(withRequestId("email-bulk-retry", async (req, ctx) => {
  const log = ctx.log;
  const responseCorsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: responseCorsHeaders });
  }

  const json = (payload: unknown, status = 200) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });

  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  if (!SUPABASE_URL || !SERVICE_ROLE) {
    log('error', 'service_credentials_missing');
    return json({ error: "service_not_configured" }, 503);
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  let authorizedByCron = false;
  try {
    authorizedByCron = await isAuthorizedCronRequest(req, async () => {
      const { data, error } = await admin
        .from("_internal_secrets")
        .select("value")
        .eq("key", "coaching_cron_secret")
        .maybeSingle();
      if (error) throw error;
      return (data as { value?: string | null } | null)?.value;
    });
  } catch (error) {
    log('error', 'cron_authorization_unavailable', {
      error: error instanceof Error ? error.message : String(error),
    });
    return json({ error: "authorization_unavailable" }, 503);
  }

  if (!authorizedByCron) {
    try {
      if (!await isAdminOrManagerRequest(req)) {
        return json({ error: "forbidden" }, 403);
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return json({ error: "unauthorized" }, 401);
      }
      log('error', 'authorization_failed');
      return json({ error: "authorization_unavailable" }, 503);
    }
  }

  try {
    const now = new Date();

    // RESERVA ANTES DE ENVIAR. Antes isto era um SELECT puro: entre a leitura e
    // a gravação de `sent_at` (que só acontece depois do envio) não havia
    // reserva, então duas execuções simultâneas — o cron sobrepondo a anterior,
    // ou um disparo manual junto do cron — selecionavam as MESMAS linhas e o
    // cliente recebia o mesmo e-mail duas vezes.
    //
    // A RPC (migration 20261202070000) faz o claim com FOR UPDATE SKIP LOCKED e
    // empurra `next_retry_at` como reserva com prazo: se esta execução morrer
    // no meio, a linha volta a ser elegível quando a reserva vence, em vez de
    // ficar presa. Mesmo padrão de claim_pending_cadence_tasks.
    //
    // Os critérios de elegibilidade e a ordem (erro mais antigo primeiro) são
    // os mesmos de antes, agora dentro da RPC.
    const { data: rows, error: readError } = await admin.rpc(
      "claim_email_bulk_drafts_for_retry" as never,
      { p_now: now.toISOString(), p_limit: SCAN_LIMIT } as never,
    );

    if (readError) throw new Error(readError.message);

    const drafts = (rows ?? []) as DraftRow[];
    if (drafts.length === 0) {
      return json({ scanned: 0, retried: 0, gaveUp: 0, skipped: 0, failed: 0 });
    }

    // Guarda de opt-out reavaliada a cada rodada: a supressão pode ter mudado.
    const { allowed, blocked } = await filterOptedOut(
      admin as never,
      drafts,
      (d) => d.recipient_email ?? "",
    );
    const allowedIds = new Set(allowed.map((d) => d.id));

    let retried = 0;
    let gaveUp = 0;
    let skipped = 0;
    let failed = 0;

    for (const d of blocked) {
      await admin
        .from("email_bulk_drafts")
        .update({
          error: "opted_out",
          next_retry_at: null,
          last_error_at: now.toISOString(),
        })
        .eq("id", d.id);
      gaveUp++;
    }

    // Remetente resolvido uma única vez; sem ele o reprocessamento é abortado.
    let fromAddress = Deno.env.get("BULK_EMAIL_FROM") ?? "";
    if (!fromAddress) {
      const { data: s } = await admin
        .from("churn_alert_settings")
        .select("email_from")
        .maybeSingle();
      fromAddress = (s as { email_from?: string } | null)?.email_from ?? "";
    }
    if (!fromAddress) {
      return json(
        { error: "sender_not_configured", scanned: drafts.length },
        400,
      );
    }

    const pacer = new SendPacer(
      resolveThrottle((k) => Deno.env.get(k) ?? undefined),
    );

    for (const d of drafts) {
      if (!allowedIds.has(d.id)) continue;

      const decision = decideRetry(d, now);
      if (decision.action === "skip") {
        skipped++;
        continue;
      }
      if (decision.action === "give_up") {
        await admin
          .from("email_bulk_drafts")
          .update({ next_retry_at: null, last_error_at: now.toISOString() })
          .eq("id", d.id);
        gaveUp++;
        continue;
      }

      if (!d.recipient_email) {
        await admin
          .from("email_bulk_drafts")
          .update({ error: "missing_recipient_email", next_retry_at: null })
          .eq("id", d.id);
        gaveUp++;
        continue;
      }

      try {
        // Rodapé/headers de descadastro entram uma única vez via prepareEmail
        // (purpose outreach) — não duplicar aqui.
        const { error } = await sendTransactionalEmail({
          supabaseUrl: SUPABASE_URL,
          serviceRoleKey: SERVICE_ROLE,
          to: d.recipient_email,
          subject: d.subject,
          html: d.body ?? "",
        });
        if (error) throw error;

        await admin
          .from("email_bulk_drafts")
          .update({
            sent_at: new Date().toISOString(),
            error: null,
            next_retry_at: null,
            retry_count: decision.attempt,
          })
          .eq("id", d.id);
        retried++;
        await pacer.afterSend();
      } catch (e) {
        const msg = (e as Error).message ?? String(e);
        await admin
          .from("email_bulk_drafts")
          .update({
            error: msg.slice(0, 500),
            retry_count: decision.attempt,
            next_retry_at: decision.nextRetryAt,
            last_error_at: new Date().toISOString(),
          })
          .eq("id", d.id);
        failed++;
      }
    }

    return json({ scanned: drafts.length, retried, gaveUp, skipped, failed });
  } catch (e) {
    log('error', 'email_bulk_retry_failed');
    return json({ error: (e as Error).message }, 500);
  }
}));
