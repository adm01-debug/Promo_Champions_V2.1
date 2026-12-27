import { getCorsHeaders } from "../_shared/cors.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import {
  getServiceClient,
  getUserClient,
  UnauthorizedError,
} from "../_shared/auth-client.ts";
import { isInternalServiceRequest } from "../_shared/internal-service-auth.ts";
import { resolveChannelCredentials } from "../_shared/secret-refs.ts";
import { type ErrorCode, errorEnvelope } from "../_shared/http-envelope.ts";
import { recordOutboundInteraction } from "../_shared/channel-interactions.ts";

interface Payload {
  ownerId: string;
  channel: "whatsapp" | "sms";
  to: string;
  body: string;
  templateId?: string;
  enrollmentId?: string;
  stepId?: string;
  /** false em mensagem de sistema (código de MFA): não entra no /multichannel. */
  registrarInteracao?: boolean;
}

interface ProviderResult {
  ok: boolean;
  providerMessageId?: string;
  error?: string;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_MESSAGE_LENGTH = 4_096;

function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return /^[+\d().\s-]+$/.test(value) && digits.length >= 6 &&
    digits.length <= 20;
}

function parsePayload(value: unknown): Payload | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;

  if (
    typeof raw.ownerId !== "string" || !UUID_RE.test(raw.ownerId) ||
    (raw.channel !== "whatsapp" && raw.channel !== "sms") ||
    typeof raw.to !== "string" || !isValidPhone(raw.to.trim()) ||
    typeof raw.body !== "string" || !raw.body.trim() ||
    raw.body.length > MAX_MESSAGE_LENGTH
  ) {
    return null;
  }

  if (
    (raw.templateId !== undefined && typeof raw.templateId !== "string") ||
    (raw.enrollmentId !== undefined &&
      (typeof raw.enrollmentId !== "string" ||
        !UUID_RE.test(raw.enrollmentId))) ||
    (raw.stepId !== undefined &&
      (typeof raw.stepId !== "string" || !UUID_RE.test(raw.stepId)))
  ) {
    return null;
  }

  return {
    ownerId: raw.ownerId,
    channel: raw.channel,
    to: raw.to.trim(),
    body: raw.body,
    templateId: raw.templateId as string | undefined,
    enrollmentId: raw.enrollmentId as string | undefined,
    stepId: raw.stepId as string | undefined,
    registrarInteracao: raw.registrarInteracao !== false,
  };
}

async function sendTwilio(
  creds: Record<string, string>,
  from: string,
  to: string,
  body: string,
  channel: "whatsapp" | "sms",
): Promise<ProviderResult> {
  const sid = creds.account_sid;
  const token = creds.auth_token;
  if (!sid || !token) return { ok: false, error: "twilio_credentials_missing" };

  const fromAddr = channel === "whatsapp" ? `whatsapp:${from}` : from;
  // `to` chega já normalizado em dígitos; Twilio exige E.164 com '+'.
  const toAddr = channel === "whatsapp" ? `whatsapp:+${to}` : `+${to}`;
  const form = new URLSearchParams({ From: fromAddr, To: toAddr, Body: body });
  const auth = btoa(`${sid}:${token}`);
  const response = await fetchWithTimeout(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, error: `twilio_${response.status}` };
  return { ok: true, providerMessageId: result?.sid };
}

async function sendMetaCloud(
  creds: Record<string, string>,
  to: string,
  body: string,
  templateId?: string,
): Promise<ProviderResult> {
  const phoneId = creds.phone_number_id;
  const token = creds.access_token;
  if (!phoneId || !token) {
    return { ok: false, error: "meta_credentials_missing" };
  }

  const payload: Record<string, unknown> = templateId
    ? {
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: { name: templateId, language: { code: "pt_BR" } },
    }
    : { messaging_product: "whatsapp", to, type: "text", text: { body } };

  const response = await fetchWithTimeout(
    `https://graph.facebook.com/v20.0/${phoneId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, error: `meta_${response.status}` };
  return { ok: true, providerMessageId: result?.messages?.[0]?.id };
}

// Evolution API (instância wpp2 na VPS): URL, apikey e instância padrão vêm de
// secrets da function, nunca hardcoded. `credentials.instance` pode sobrescrever
// a instância por dono; o número vai sem prefixo "whatsapp:".
async function sendEvolution(
  creds: Record<string, string>,
  to: string,
  body: string,
): Promise<ProviderResult> {
  const baseUrl = Deno.env.get("EVOLUTION_API_URL")?.replace(/\/+$/, "");
  const apiKey = Deno.env.get("EVOLUTION_API_KEY");
  const instance = creds.instance || Deno.env.get("EVOLUTION_INSTANCE");
  if (!baseUrl || !apiKey || !instance) {
    return { ok: false, error: "evolution_credentials_missing" };
  }

  const response = await fetchWithTimeout(
    `${baseUrl}/message/sendText/${encodeURIComponent(instance)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: apiKey,
      },
      body: JSON.stringify({ number: to, text: body }),
    },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, error: `evolution_${response.status}` };
  return { ok: true, providerMessageId: result?.key?.id ?? result?.messageId };
}

async function sendZapi(
  creds: Record<string, string>,
  to: string,
  body: string,
): Promise<ProviderResult> {
  const instance = creds.instance_id;
  const token = creds.token;
  const clientToken = creds.client_token;
  if (!instance || !token) {
    return { ok: false, error: "zapi_credentials_missing" };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (clientToken) headers["Client-Token"] = clientToken;
  const response = await fetchWithTimeout(
    `https://api.z-api.io/instances/${instance}/token/${token}/send-text`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ phone: to, message: body }),
    },
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, error: `zapi_${response.status}` };
  return { ok: true, providerMessageId: result?.messageId || result?.id };
}

Deno.serve(withRequestId("send-multichannel-message", async (req, ctx) => {
  const responseCorsHeaders = getCorsHeaders(req);
  const json = (body: Record<string, unknown>, status = 200): Response => {
    return new Response(JSON.stringify(body), {
      status,
      headers: { ...responseCorsHeaders, "Content-Type": "application/json" },
    });
  };

  const fail = (
    code: ErrorCode,
    message: string,
    status?: number,
    details?: unknown,
  ): Response => {
    const res = errorEnvelope(code, message, {
      requestId: ctx.requestId,
      status,
      details,
    });
    for (const [name, value] of Object.entries(responseCorsHeaders)) {
      res.headers.set(name, value);
    }
    return res;
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: responseCorsHeaders });
  }
  if (req.method !== "POST") {
    return fail("BAD_REQUEST", "method_not_allowed", 405);
  }
  if (req.headers.has("x-mock-provider")) {
    return fail("FORBIDDEN", "mock_provider_disabled");
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    ctx.log("error", "environment_not_configured");
    return fail("INTERNAL_ERROR", "service_not_configured", 503);
  }

  const internalRequest = isInternalServiceRequest(req);
  let caller: Awaited<ReturnType<typeof getUserClient>> | null = null;

  if (!internalRequest) {
    try {
      caller = await getUserClient(req);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return fail("UNAUTHORIZED", "unauthorized");
      }
      ctx.log("error", "user_authentication_failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return fail("INTERNAL_ERROR", "service_not_configured", 503);
    }
  }

  let payload: Payload | null;
  try {
    payload = parsePayload(await req.json());
  } catch {
    return fail("BAD_REQUEST", "invalid_json");
  }
  if (!payload) return fail("BAD_REQUEST", "invalid_payload");

  // `record_outbound_message` é uma RPC privilegiada. Enrollment e step são
  // referências de auditoria internas, não uma escolha do navegador: aceitar
  // IDs arbitrários de uma chamada humana permitiria registrar atividade em
  // uma cadência de terceiro. Jobs autenticados por service_role continuam
  // podendo propagar esses vínculos já carregados do banco.
  if (!internalRequest && (payload.enrollmentId || payload.stepId)) {
    return fail("FORBIDDEN", "direct_cadence_reference_forbidden");
  }

  let supabase;
  try {
    supabase = getServiceClient(
      "send-multichannel-message lê credenciais e registra o resultado do provedor",
    );
  } catch (error) {
    ctx.log("error", "service_client_unavailable", {
      error: error instanceof Error ? error.message : String(error),
    });
    return fail("INTERNAL_ERROR", "service_not_configured", 503);
  }

  if (caller && payload.ownerId !== caller.userId) {
    const { data: isAdminOrManager, error: roleError } = await caller.client
      .rpc(
        "is_admin_or_manager" as never,
        { _user_id: caller.userId } as never,
      );
    if (roleError) {
      ctx.log("error", "role_check_failed", { error: roleError.message });
      return fail("INTERNAL_ERROR", "authorization_unavailable", 503);
    }
    if (!isAdminOrManager) return fail("FORBIDDEN", "forbidden");
  }

  // LGPD: quem está na lista de supressão não pode ser contactado por
  // nenhum canal. O destinatário é resolvido pelo telefone (match de
  // dígitos em clients) via is_recipient_opted_out -> is_email_opted_out;
  // falha na checagem fecha o envio, como no filterOptedOut do e-mail.
  const { data: optedOut, error: optOutError } = await supabase.rpc(
    "is_recipient_opted_out",
    { p_phone: payload.to },
  );
  if (optOutError) {
    ctx.log("error", "opt_out_check_failed", { error: optOutError.message });
    return fail("INTERNAL_ERROR", "send_failed");
  }
  if (optedOut === true) {
    ctx.log("info", "recipient_opted_out", { channel: payload.channel });
    return fail("CONFLICT", "recipient_opted_out", 409, { skipped: true });
  }

  try {
    const { data: credential, error: credentialError } = await supabase
      .from("channel_credentials")
      .select("id, owner_id, provider, credentials, from_number")
      .eq("owner_id", payload.ownerId)
      .eq("channel", payload.channel)
      .eq("enabled", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (credentialError) throw credentialError;
    if (!credential) {
      return json({ ok: false, error: "no_credentials", skipped: true });
    }

    if (
      !credential.credentials || typeof credential.credentials !== "object" ||
      Array.isArray(credential.credentials)
    ) {
      return fail("UPSTREAM_ERROR", "invalid_provider_credentials");
    }
    // Campos sensíveis podem viver fora do jsonb, via integration_secret_refs
    // (env/internal) — ref resolvido tem precedência sobre o texto puro.
    const credentials = await resolveChannelCredentials(supabase, credential);

    // Destino sempre em dígitos para o provedor: payload.to pode vir com
    // máscara ('+55 (11) 9xxxx-xxxx') e cada API normaliza diferente — o
    // mesmo valor gravado em to_number no record_outbound_message.
    const toDigits = payload.to.replace(/\D/g, "");

    let result: ProviderResult;
    switch (credential.provider) {
      case "twilio":
        result = await sendTwilio(
          credentials,
          credential.from_number ?? "",
          toDigits,
          payload.body,
          payload.channel,
        );
        break;
      case "meta_cloud":
        result = await sendMetaCloud(
          credentials,
          toDigits,
          payload.body,
          payload.templateId,
        );
        break;
      case "evolution":
        if (payload.channel !== "whatsapp") {
          result = { ok: false, error: "provider_not_supported" };
          break;
        }
        result = await sendEvolution(
          credentials as Record<string, string>,
          toDigits,
          payload.body,
        );
        break;
      case "zapi":
        result = await sendZapi(
          credentials,
          toDigits,
          payload.body,
        );
        break;
      default:
        result = { ok: false, error: "provider_not_supported" };
    }

    const { data: outboundMessageId, error: recordError } = await supabase.rpc(
      "record_outbound_message",
      {
        _owner_id: payload.ownerId,
        _enrollment_id: payload.enrollmentId ?? null,
        _step_id: payload.stepId ?? null,
        _channel: payload.channel,
        // to_number sempre em dígitos: o match de replies no
        // whatsapp-inbound-webhook compara dígitos/'+'+dígitos e telefone
        // mascarado ('+55 (11) 9xxxx-xxxx') nunca casaria, travando a cadência.
        _to: payload.to.replace(/\D/g, ""),
        _body: payload.body,
        _provider: credential.provider,
        _provider_msg_id: result.providerMessageId ?? null,
        _status: result.ok ? "sent" : "failed",
        _error: result.error ?? null,
        _template_id: payload.templateId ?? null,
      },
    );

    // A mensagem já saiu: falha no histórico do painel só vai para o log.
    if (payload.registrarInteracao || !internalRequest) {
      await recordOutboundInteraction(supabase, {
        ownerId: payload.ownerId,
        channel: payload.channel,
        to: toDigits,
        body: payload.body,
        sent: result.ok,
        enrollmentId: payload.enrollmentId,
        providerMessageId: result.providerMessageId,
      }).catch((error) => {
        ctx.log("error", "channel_interaction_record_failed", {
          error: error?.message ?? String(error),
        });
      });
    }

    if (recordError) {
      ctx.log("error", "outbound_message_record_failed", {
        provider: credential.provider,
        provider_message_id: result.providerMessageId ?? null,
        error: recordError.message,
      });
      if (!result.ok) {
        return fail("UPSTREAM_ERROR", result.error ?? "send_failed", 502, {
          providerMessageId: result.providerMessageId,
          recorded: false,
        });
      }
      return json({
        ok: true,
        providerMessageId: result.providerMessageId,
        recorded: false,
      }, 202);
    }

    if (!result.ok) {
      return fail("UPSTREAM_ERROR", result.error ?? "send_failed", 502, {
        providerMessageId: result.providerMessageId,
        outboundMessageId,
        recorded: true,
      });
    }
    return json({
      ok: true,
      providerMessageId: result.providerMessageId,
      outboundMessageId,
      recorded: true,
    });
  } catch (error) {
    ctx.log("error", "send_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return fail("INTERNAL_ERROR", "send_failed");
  }
}));
