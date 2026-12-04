import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";

/**
 * Entrega do codigo de MFA por SMS.
 *
 * Antes desta function a aba SMS do MFA afirmava "codigo enviado" sem que nada
 * saisse do servidor: `setup_sms_mfa` gravava o codigo em
 * `sms_verification_codes` e parava ali. O codigo e gerado pela RPC
 * `gerar_codigo_sms_mfa` (security definer, escopo auth.uid) e nunca volta ao
 * navegador — so e enviado ao telefone do proprio usuario.
 */
Deno.serve(withRequestId("mfa-sms-code", async (req, ctx) => {
  const cors = getCorsHeaders(req);
  const json = (body: Record<string, unknown>, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: cors });
  }
  if (req.method !== "POST") {
    return json({ ok: false, error: "method_not_allowed" }, 405);
  }

  let caller;
  try {
    caller = await getUserClient(req);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return json({ ok: false, error: "unauthorized" }, 401);
    }
    ctx.log("error", "user_authentication_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return json({ ok: false, error: "internal_error" }, 500);
  }

  const { data: gerado, error: erroGeracao } = await caller.client.rpc(
    "gerar_codigo_sms_mfa",
  );
  if (erroGeracao) {
    ctx.log("error", "sms_code_generation_failed", {
      detail: erroGeracao.message,
    });
    return json({ ok: false, error: "internal_error" }, 500);
  }

  const resultado = (gerado ?? {}) as {
    status?: string;
    phone_number?: string;
    code?: string;
    retry_after_seconds?: number;
  };

  // Estados que nao geram envio sao devolvidos como estao: a UI mostra a
  // verdade (sem canal configurado, aguarde o reenvio, telefone ausente) em
  // vez de anunciar um codigo que nunca chegara.
  if (resultado.status !== "enviado" || !resultado.code || !resultado.phone_number) {
    return json({
      ok: false,
      status: resultado.status ?? "indisponivel",
      retry_after_seconds: resultado.retry_after_seconds ?? null,
      phone_number: resultado.phone_number ?? null,
    });
  }

  const admin = getServiceClient("mfa-sms-code envia o codigo pelo canal Twilio");
  const { data: envio, error: erroEnvio } = await admin.functions.invoke(
    "send-multichannel-message",
    {
      body: {
        ownerId: caller.userId,
        channel: "sms",
        to: resultado.phone_number,
        body:
          `Seu codigo de verificacao Promo Champions e ${resultado.code}. ` +
          "Valido por 10 minutos.",
      },
    },
  );

  if (erroEnvio) {
    ctx.log("error", "sms_dispatch_failed", { detail: erroEnvio.message });
    return json({ ok: false, status: "falha_envio" }, 502);
  }

  const envioOk = (envio as { ok?: boolean } | null)?.ok === true;
  if (!envioOk) {
    ctx.log("error", "sms_provider_rejected", {
      detail: (envio as { error?: string } | null)?.error ?? "sem_detalhe",
    });
    return json({ ok: false, status: "falha_envio" }, 502);
  }

  return json({ ok: true, status: "enviado", phone_number: resultado.phone_number });
}));