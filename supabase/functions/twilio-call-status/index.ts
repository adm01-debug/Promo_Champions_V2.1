import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { withRequestId } from "../_shared/request-id.ts";
import { verifyTwilioSignatureAny } from "../_shared/webhook-auth.ts";
import { readUtf8BodyWithinLimit } from "../_shared/request-body.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";
import { resolveChannelCredentials } from "../_shared/secret-refs.ts";
import { errorEnvelope } from "../_shared/http-envelope.ts";

const dispositionMap: Record<string, string> = {
  completed: "connected",
  busy: "busy",
  "no-answer": "no_answer",
  failed: "no_answer",
  canceled: "no_answer",
};

// URLs candidatas para o canonical string da Twilio: a URL efetiva do request
// e a reconstrução determinística via SUPABASE_URL (cobre reescrita de proxy).
// TWILIO_CALL_STATUS_URL permite override explícito, como TWILIO_WEBHOOK_URL
// faz para o multichannel-status-webhook.
function candidateUrls(req: Request): string[] {
  const urls = new Set<string>();
  const override = Deno.env.get("TWILIO_CALL_STATUS_URL");
  if (override) urls.add(override);
  urls.add(req.url);
  const base = Deno.env.get("SUPABASE_URL");
  if (base) {
    const search = new URL(req.url).search;
    urls.add(`${base}/functions/v1/twilio-call-status${search}`);
  }
  return [...urls];
}

Deno.serve(
  withRequestId("twilio-call-status", async (req, ctx) => {
    const limited = enforceRateLimit(req, {
      name: "twilio-call-status",
      limit: 240,
      windowSeconds: 60,
    });
    if (limited) return limited;

    // Corpo cru ANTES de qualquer parse: a assinatura da Twilio cobre o corpo
    // form-urlencoded byte a byte (padrão do multichannel-status-webhook).
    const rawBody = await readUtf8BodyWithinLimit(req, 64 * 1024);
    if (rawBody === null) {
      return errorEnvelope("BAD_REQUEST", "payload_too_large", { status: 413, requestId: ctx.requestId });
    }

    try {
      const form = new URLSearchParams(rawBody);
      const callSid = form.get("CallSid");
      if (!callSid) {
        return errorEnvelope("BAD_REQUEST", "Missing CallSid", { requestId: ctx.requestId });
      }

      const admin = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );

      // Sessão primeiro: além do update, ela dá o owner e portanto o auth_token
      // do tenant que originou a chamada (credenciais Twilio são por tenant).
      const { data: session, error: sessionErr } = await admin
        .from("twilio_call_sessions")
        .select("*")
        .eq("call_sid", callSid)
        .maybeSingle();
      if (sessionErr) {
        // Falha de banco não pode decidir o caminho de auth (503/401 enganoso) —
        // a Twilio não repete callbacks; 500 sinaliza problema nosso.
        ctx.log("error", "session_lookup_failed", {
          detail: sessionErr.message,
        });
        return errorEnvelope("INTERNAL_ERROR", "internal_error", { requestId: ctx.requestId });
      }

      let tenantToken: string | null = null;
      if (session?.owner_id) {
        const { data: cred, error: credErr } = await admin
          .from("channel_credentials")
          .select("id, owner_id, credentials")
          .eq("owner_id", session.owner_id)
          .eq("provider", "twilio")
          .eq("enabled", true)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (credErr) {
          ctx.log("error", "credentials_lookup_failed", {
            detail: credErr.message,
          });
          return errorEnvelope("INTERNAL_ERROR", "internal_error", { requestId: ctx.requestId });
        }
        // integration_secret_refs tem precedência sobre o jsonb em texto puro.
        const creds: Record<string, string> = cred
          ? await resolveChannelCredentials(admin, cred)
          : {};
        tenantToken = creds.auth_token ?? null;
      }

      // Tenant tem precedência; global é só fallback (nunca em paralelo — senão
      // vira chave-mestra cross-tenant). Sem token nenhum, cai no 401 genérico
      // abaixo (sem oráculo de configuração); o log diferencia.
      const globalToken = Deno.env.get("TWILIO_AUTH_TOKEN") ?? null;
      const tokens = tenantToken ? [tenantToken] : [globalToken];
      if (!tenantToken && !globalToken) {
        ctx.log("error", "webhook_not_configured", {
          reason: "no_twilio_auth_token",
        });
      }

      const signatureOk = await verifyTwilioSignatureAny(
        tokens,
        candidateUrls(req),
        rawBody,
        req.headers.get("content-type") ?? "",
        req.headers.get("x-twilio-signature"),
      );
      if (!signatureOk) {
        ctx.log("warn", "invalid_signature", { call_sid: callSid });
        return errorEnvelope("UNAUTHORIZED", "invalid_signature", { requestId: ctx.requestId });
      }

      if (!session) {
        return errorEnvelope("NOT_FOUND", "unknown_call_sid", { requestId: ctx.requestId });
      }

      const status = form.get("CallStatus") ?? "";
      const duration = form.get("CallDuration");
      const recordingUrl = form.get("RecordingUrl");
      const recordingSid = form.get("RecordingSid");
      const price = form.get("Price");

      // Dedupe (mesmo padrão de receive-quote-sync): a reserva única precede
      // qualquer efeito colateral. A chave inclui hash do corpo cru — um
      // reenvio byte-idêntico cai no 23505 e é ignorado, mas um callback do
      // mesmo status trazendo dados novos (Price/CallDuration/RecordingSid)
      // tem hash diferente e é processado normalmente.
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(rawBody),
      );
      const payloadHash = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 16);
      const dedupeKey = `twilio-call-status:${callSid}:${payloadHash}`;
      const { data: dedupeReservation, error: dedupeErr } = await admin
        .from("webhook_inbound_dedupe")
        .insert({
          correlation_key: dedupeKey,
          event: status ? `call-status:${status}` : "call-status:recording",
          source: "twilio",
          payload: Object.fromEntries(form.entries()),
        })
        .select("id")
        .single();
      if (dedupeErr) {
        if ((dedupeErr as { code?: string }).code === "23505") {
          return new Response("duplicate_ignored", { status: 200 });
        }
        ctx.log("error", "dedupe_failed", {
          detail: dedupeErr.message,
          call_sid: callSid,
        });
        return errorEnvelope("INTERNAL_ERROR", "internal_error", { requestId: ctx.requestId });
      }
      const dedupeReservationId =
        (dedupeReservation as { id?: string } | null)?.id ?? null;

      // A resposta continua 200 (a Twilio não repete statusCallback), mas a
      // reserva é liberada quando um efeito falha para um reenvio legítimo
      // não ser engolido como duplicado.
      const releaseDedupeReservation = async () => {
        if (!dedupeReservationId) return;
        const { error: releaseErr } = await admin
          .from("webhook_inbound_dedupe")
          .delete()
          .eq("id", dedupeReservationId);
        if (releaseErr) {
          ctx.log("error", "dedupe_release_failed", {
            detail: releaseErr.message,
          });
        }
      };

      // Callbacks de gravação chegam SEM CallStatus — não sobrescrever o estado
      // real com string vazia.
      const update: Record<string, unknown> = {};
      if (status) update.status = status;
      // Número torto virava NaN, que o JSON grava como null por cima do valor da
      // ligação. Só o campo é ignorado: recusar o callback perderia o status,
      // porque a Twilio não reenvia.
      const numeroTorto = (campo: string) => ctx.log("warn", "numero_invalido", { campo, call_sid: callSid });
      // Só espaços viraria 0 em Number(), também por cima do valor.
      if (duration?.trim()) {
        const segundos = Number(duration);
        if (Number.isInteger(segundos) && segundos >= 0) update.duration_seconds = segundos;
        else numeroTorto("CallDuration");
      }
      if (recordingUrl) update.recording_url = `${recordingUrl}.mp3`;
      if (recordingSid) update.recording_sid = recordingSid;
      if (price?.trim()) {
        const valor = Number(price);
        if (Number.isFinite(valor)) update.price = valor;
        else numeroTorto("Price");
      }
      if (
        status === "completed" ||
        status === "failed" ||
        status === "canceled" ||
        status === "busy" ||
        status === "no-answer"
      ) {
        update.ended_at = new Date().toISOString();
      }

      const { data: updated, error: updateErr } = await admin
        .from("twilio_call_sessions")
        .update(update)
        .eq("call_sid", callSid)
        .select()
        .maybeSingle();
      if (updateErr) {
        await releaseDedupeReservation();
      }

      // Auto-create call_log on completion
      if (
        updated &&
        (status === "completed" ||
          status === "no-answer" ||
          status === "busy" ||
          status === "failed")
      ) {
        const disposition = dispositionMap[status] ?? "no_answer";
        const { data: existing } = await admin
          .from("call_logs")
          .select("id")
          .eq("call_sid", callSid)
          .maybeSingle();

        if (!existing) {
          const { error: logErr } = await admin.from("call_logs").insert({
            owner_id: updated.owner_id,
            sale_id: updated.sale_id,
            queue_item_id: updated.queue_item_id,
            call_sid: callSid,
            disposition,
            duration_seconds: updated.duration_seconds ?? 0,
            notes: status === "completed"
              ? "Chamada Twilio concluída"
              : `Chamada Twilio: ${status}`,
          });
          if (logErr) {
            ctx.log("error", "call_log_insert_failed", {
              detail: logErr.message,
              call_sid: callSid,
            });
            await releaseDedupeReservation();
          }
        }
      }

      return new Response("ok", { status: 200 });
    } catch (e) {
      ctx.log("error", "twilio_call_status_failed", {
        error: e instanceof Error ? e.message : String(e),
      });
      return errorEnvelope("INTERNAL_ERROR", "internal_error", { requestId: ctx.requestId });
    }
  }),
);
