// receive-quote-sync
// Endpoint único que atende DOIS emissores:
//
// A) Fluxo V4 (legado) — sem header x-webhook-event
//    - Secret: QUOTE_SYNC_WEBHOOK_SECRET
//    - Body:   { event, data, correlation_key }
//    - Destino: upsert em public.quotes (por external_quote_id)
//    - Resposta: { status: "ok"|"duplicate_ignored", ... }
//
// B) Fluxo PromoGifts — header x-webhook-event ou x-event presente
//    - Secret: PROMOGIFTS_WEBHOOK_SECRET
//    - Headers: x-webhook-signature (hex), x-webhook-event, x-correlation-key
//    - Body:   { event, payload, correlation_key }
//    - Destino: upsert em public.quotes_inbound (por quote_id)
//    - Resposta: { ok:true, status:"processed"|"duplicate_ignored", ... }
//
// Ambos compartilham public.webhook_inbound_dedupe e public.quote_sync_inbound_log.

import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { getCorsHeaders } from "../_shared/cors.ts";
import { enforceRateLimit } from "../_shared/rate-limit.ts";
import { withRequestId } from "../_shared/request-id.ts";
import { comRegistroDeEntradaWebhook } from "../_shared/webhook-inbound-log.ts";
import { readUtf8BodyWithinLimit } from "../_shared/request-body.ts";
import { ehUrlPdfDoProjeto } from "../_shared/quote-pdf-url.ts";
import { statusPermitidoNaSincronizacao } from "./status-oficial.ts";

const encoder = new TextEncoder();
const MAX_WEBHOOK_BODY_BYTES = 240 * 1024;
const MAX_EVENT_LENGTH = 120;
const MAX_CORRELATION_KEY_LENGTH = 128;
const MAX_EXTERNAL_QUOTE_ID_LENGTH = 128;

function isBoundedText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.length <= maxLength && value.trim().length > 0;
}

async function hmacSha256Hex(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
  });
}

async function logInbound(
  supabase: SupabaseClient | null,
  entry: {
    correlation_key?: string | null;
    event?: string | null;
    status: string;
    http_status: number;
    error_message?: string | null;
    external_quote_id?: string | null;
    quote_id?: string | null;
    payload?: unknown;
    source?: string;
  },
) {
  if (!supabase) return;
  try {
    await supabase.from("quote_sync_inbound_log").insert({
      correlation_key: entry.correlation_key ?? null,
      event: entry.event ?? null,
      status: entry.status,
      http_status: entry.http_status,
      error_message: entry.error_message ?? null,
      external_quote_id: entry.external_quote_id ?? null,
      quote_id: entry.quote_id ?? null,
      payload: entry.payload ?? {},
      source: entry.source ?? "v4",
    });
  } catch (e) {
    console.error("[receive-quote-sync] failed to write inbound log", e);
  }
}

/**
 * A reserva de deduplicação serializa replays antes da escrita. Quando a
 * escrita posterior falha, libera-se a linha exata criada nesta requisição
 * para que o retry legítimo do provedor possa tentar novamente. Atomicidade
 * absoluta entre as tabelas ainda exige RPC/transação no banco reconciliado.
 */
async function releaseDedupeReservation(
  supabase: SupabaseClient,
  reservationId: string,
): Promise<void> {
  const { error } = await supabase
    .from("webhook_inbound_dedupe")
    .delete()
    .eq("id", reservationId);
  if (error) {
    console.error("[receive-quote-sync] failed to release dedupe reservation", {
      reservationId,
      error: error.message,
    });
  }
}

// ─── Fluxo V4 (legado) ──────────────────────────────────────────────────────
const QUOTE_COLUMNS = [
  "title", "description", "client_name", "client_email", "client_phone",
  "seller_name", "total_value", "subtotal", "discount_percent",
  "discount_amount", "currency", "status", "valid_until", "quote_number",
  "items", "notes", "external_reference", "external_seller_id", "pdf_url",
] as const;

async function handleV4(
  supabase: SupabaseClient,
  rawBody: string,
  signatureHeader: string,
  req: Request,
): Promise<Response> {
  const secret = Deno.env.get("QUOTE_SYNC_WEBHOOK_SECRET");
  if (!secret) {
    console.error("[receive-quote-sync/v4] QUOTE_SYNC_WEBHOOK_SECRET missing");
    await logInbound(supabase, {
      status: "server_misconfigured", http_status: 500,
      error_message: "QUOTE_SYNC_WEBHOOK_SECRET missing", source: "v4",
    });
    return json(req, { error: "server_misconfigured" }, 500);
  }

  const expected = await hmacSha256Hex(secret, rawBody);
  const provided = signatureHeader.startsWith("sha256=")
    ? signatureHeader.slice("sha256=".length)
    : signatureHeader;
  if (!timingSafeEqual(expected, provided.toLowerCase())) {
    await logInbound(supabase, {
      status: "invalid_signature", http_status: 401,
      error_message: "assinatura HMAC não confere", source: "v4",
    });
    return json(req, { error: "invalid_signature" }, 401);
  }

  let parsed: { event?: string; data?: Record<string, unknown>; correlation_key?: string };
  try { parsed = JSON.parse(rawBody); }
  catch {
    await logInbound(supabase, { status: "invalid_json", http_status: 400, source: "v4" });
    return json(req, { error: "invalid_json" }, 400);
  }

  const { event, data, correlation_key } = parsed;
  if (!isBoundedText(event, MAX_EVENT_LENGTH)) {
    await logInbound(supabase, { status: "event_required", http_status: 400, correlation_key, payload: parsed, source: "v4" });
    return json(req, { error: "event_required" }, 400);
  }
  if (!isBoundedText(correlation_key, MAX_CORRELATION_KEY_LENGTH)) {
    await logInbound(supabase, { status: "correlation_key_required", http_status: 400, event, payload: parsed, source: "v4" });
    return json(req, { error: "correlation_key_required" }, 400);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    await logInbound(supabase, { status: "data_required", http_status: 400, event, correlation_key, payload: parsed, source: "v4" });
    return json(req, { error: "data_required" }, 400);
  }

  const externalQuoteId = (data as Record<string, unknown>).external_quote_id
    ?? (data as Record<string, unknown>).quote_id
    ?? (data as Record<string, unknown>).id;
  if (!isBoundedText(externalQuoteId, MAX_EXTERNAL_QUOTE_ID_LENGTH)) {
    await logInbound(supabase, { status: "external_quote_id_required", http_status: 400, event, correlation_key, payload: parsed, source: "v4" });
    return json(req, { error: "external_quote_id_required" }, 400);
  }

  // `pdf_url` está em QUOTE_COLUMNS, então o payload externo grava direto em
  // `public.quotes` — e o front abre esse valor. Sem esta checagem, um emissor
  // externo apontava o botão "PDF Original" para qualquer endereço de terceiro
  // (redirecionamento aberto a partir do CRM). Só objeto do bucket
  // `quote-pdfs` do próprio projeto passa. Recusa explícita, e não descarte
  // silencioso da coluna, para o emissor corrigir a origem: `pdf_url` de outra
  // origem é bug do emissor ou segredo vazado, e os dois precisam aparecer no
  // log de inbound.
  const pdfUrlRecebida = (data as Record<string, unknown>).pdf_url;
  if (
    pdfUrlRecebida !== undefined && pdfUrlRecebida !== null &&
    !ehUrlPdfDoProjeto(pdfUrlRecebida, Deno.env.get("SUPABASE_URL"))
  ) {
    await logInbound(supabase, {
      // 'bad_request' e nao 'pdf_url_invalid': o CHECK
      // chk_qs_inbound_log_status_allowed (migration 20260707114811:15-17)
      // so aceita accepted|duplicate|rejected|error|ignored|processed|
      // method_not_allowed|unauthorized|not_found|bad_request. Com rotulo fora
      // da lista o INSERT era recusado e logInbound engole a excecao no
      // try/catch — a recusa ficaria INVISIVEL, exatamente o oposto do que
      // este bloco existe para fazer. O rotulo especifico vai em error_message.
      status: "bad_request", http_status: 400, event, correlation_key,
      external_quote_id: externalQuoteId,
      error_message:
        "pdf_url_invalid: precisa ser objeto do bucket quote-pdfs deste projeto",
      payload: parsed, source: "v4",
    });
    return json(req, { error: "pdf_url_invalid" }, 400);
  }

  const { data: dedupeReservation, error: dedupeErr } = await supabase
    .from("webhook_inbound_dedupe")
    .insert({ correlation_key, event, source: "v4", payload: parsed as unknown as Record<string, unknown> })
    .select("id")
    .single();

  if (dedupeErr) {
    if ((dedupeErr as { code?: string }).code === "23505") {
      await logInbound(supabase, { status: "duplicate_ignored", http_status: 200, event, correlation_key, external_quote_id: externalQuoteId, payload: parsed, source: "v4" });
      return json(req, { status: "duplicate_ignored", correlation_key }, 200);
    }
    await logInbound(supabase, { status: "dedupe_failed", http_status: 500, event, correlation_key, external_quote_id: externalQuoteId, error_message: dedupeErr.message, payload: parsed, source: "v4" });
    return json(req, { error: "dedupe_failed", details: dedupeErr.message }, 500);
  }

  const dedupeReservationId = (dedupeReservation as { id?: string } | null)?.id;
  if (!dedupeReservationId) {
    await logInbound(supabase, { status: "dedupe_failed", http_status: 500, event, correlation_key, external_quote_id: externalQuoteId, error_message: "dedupe reservation sem id", payload: parsed, source: "v4" });
    return json(req, { error: "dedupe_failed" }, 500);
  }

  const quoteRow: Record<string, unknown> = {
    external_quote_id: externalQuoteId,
    source: "v4",
    synced_from_external: true,
    last_synced_at: new Date().toISOString(),
    sync_status: "synced",
  };
  for (const col of QUOTE_COLUMNS) {
    const v = (data as Record<string, unknown>)[col];
    if (v !== undefined) quoteRow[col] = v;
  }
  if (!quoteRow.title) quoteRow.title = `Orçamento ${externalQuoteId}`;
  if (!quoteRow.client_name) quoteRow.client_name = "Cliente V4";
  if (quoteRow.total_value === undefined) quoteRow.total_value = 0;

  const { data: existing, error: selErr } = await supabase
    .from("quotes").select("id, status").eq("external_quote_id", externalQuoteId).maybeSingle();
  if (selErr) {
    await releaseDedupeReservation(supabase, dedupeReservationId);
    await logInbound(supabase, { status: "lookup_failed", http_status: 500, event, correlation_key, external_quote_id: externalQuoteId, error_message: selErr.message, payload: parsed, source: "v4" });
    return json(req, { error: "lookup_failed", details: selErr.message }, 500);
  }

  // Status oficial (aprovado/recusado/convertido) é do Champions: o V4 não grava.
  const statusPermitido = statusPermitidoNaSincronizacao(
    quoteRow.status,
    (existing as { status?: string | null } | null)?.status ?? null,
    Boolean(existing?.id),
  );
  if (statusPermitido === undefined) delete quoteRow.status;
  else quoteRow.status = statusPermitido;

  type SyncedQuote = { id: string; external_quote_id: string; status: string };
  let upserted: SyncedQuote | null = null;
  if (existing?.id) {
    const { data: updated, error: updErr } = await supabase
      .from("quotes").update(quoteRow).eq("id", existing.id)
      .select("id, external_quote_id, status").single();
    if (updErr) {
      await releaseDedupeReservation(supabase, dedupeReservationId);
      await logInbound(supabase, { status: "upsert_failed", http_status: 500, event, correlation_key, external_quote_id: externalQuoteId, error_message: updErr.message, payload: parsed, source: "v4" });
      return json(req, { error: "upsert_failed", details: updErr.message }, 500);
    }
    upserted = updated as SyncedQuote;
  } else {
    const { data: inserted, error: insErr } = await supabase
      .from("quotes").insert(quoteRow)
      .select("id, external_quote_id, status").single();
    if (insErr) {
      await releaseDedupeReservation(supabase, dedupeReservationId);
      await logInbound(supabase, { status: "upsert_failed", http_status: 500, event, correlation_key, external_quote_id: externalQuoteId, error_message: insErr.message, payload: parsed, source: "v4" });
      return json(req, { error: "upsert_failed", details: insErr.message }, 500);
    }
    upserted = inserted as SyncedQuote;
  }

  await logInbound(supabase, {
    status: existing?.id ? "updated" : "created",
    http_status: 200, event, correlation_key,
    external_quote_id: externalQuoteId, quote_id: upserted?.id ?? null,
    payload: parsed, source: "v4",
  });

  return json(req, { status: "ok", event, correlation_key, quote: upserted }, 200);
}

// ─── Fluxo PromoGifts ───────────────────────────────────────────────────────
function isUuid(v: unknown): v is string {
  return typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}

/** Os dois avisos que podem querer dizer "reaberto". Os outros só atualizam o espelho. */
const EVENTOS_DE_SITUACAO = new Set(["quote.pending", "quote.draft"]);

/** Aviso sem chave própria: o mesmo orçamento, na mesma situação e na mesma hora, é o mesmo aviso. */
function chaveDoAviso(payload: unknown): string | undefined {
  const p = payload as Record<string, unknown> | null | undefined;
  if (typeof p?.quote_id !== "string" || typeof p.status !== "string" || typeof p.event_at !== "string") return undefined;
  return `gifts:${p.quote_id}:${p.status}:${p.event_at}`;
}

/** Nome do evento no cabeçalho: x-webhook-event, ou x-event do despachante do Gifts. */
const eventoDoCabecalho = (req: Request) => req.headers.get("x-webhook-event") ?? req.headers.get("x-event");

async function handlePromoGifts(
  supabase: SupabaseClient,
  rawBody: string,
  signatureHeader: string,
  headerEvent: string | null,
  headerCorrelation: string | null,
  requestId: string,
  req: Request,
): Promise<Response> {
  const secret = Deno.env.get("PROMOGIFTS_WEBHOOK_SECRET");
  if (!secret) {
    console.error("[receive-quote-sync/promogifts] PROMOGIFTS_WEBHOOK_SECRET missing");
    await logInbound(supabase, {
      status: "secret_not_configured", http_status: 401,
      error_message: "PROMOGIFTS_WEBHOOK_SECRET missing", source: "promogifts",
    });
    return json(req, { ok: false, error: "secret_not_configured", hint: "Configure PROMOGIFTS_WEBHOOK_SECRET no Promo Champions" }, 401);
  }

  if (!signatureHeader) {
    await logInbound(supabase, { status: "hmac_missing", http_status: 401, source: "promogifts" });
    return json(req, { ok: false, error: "hmac_missing", hint: "Envie o header x-webhook-signature" }, 401);
  }

  const expected = await hmacSha256Hex(secret, rawBody);
  const provided = signatureHeader.startsWith("sha256=")
    ? signatureHeader.slice("sha256=".length)
    : signatureHeader;
  if (!timingSafeEqual(expected, provided.toLowerCase())) {
    await logInbound(supabase, {
      status: "hmac_mismatch", http_status: 401,
      error_message: "HMAC divergente", source: "promogifts",
    });
    return json(req, { ok: false, error: "hmac_mismatch", hint: "Verifique o segredo compartilhado" }, 401);
  }

  let parsed: {
    event?: string;
    payload?: Record<string, unknown>;
    // O despachante de avisos do Gifts manda { event, timestamp, version, data }, sem correlation_key.
    data?: Record<string, unknown>;
    correlation_key?: string;
  };
  try { parsed = JSON.parse(rawBody); }
  catch {
    await logInbound(supabase, { status: "invalid_payload", http_status: 400, source: "promogifts", error_message: "JSON inválido" });
    return json(req, { ok: false, error: "invalid_payload", details: "invalid_json" }, 400);
  }

  const event = parsed.event ?? headerEvent ?? undefined;
  const payload = parsed.payload ?? parsed.data;
  const correlationKey = parsed.correlation_key ?? headerCorrelation ?? chaveDoAviso(payload);

  const missing: string[] = [];
  if (!isBoundedText(event, MAX_EVENT_LENGTH)) missing.push("event");
  if (!isBoundedText(correlationKey, MAX_CORRELATION_KEY_LENGTH)) missing.push("correlation_key");
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) missing.push("payload");
  if (missing.length > 0) {
    await logInbound(supabase, {
      status: "invalid_payload", http_status: 400, event, correlation_key: correlationKey,
      payload: parsed, error_message: `missing:${missing.join(",")}`, source: "promogifts",
    });
    return json(req, { ok: false, error: "invalid_payload", details: { missing } }, 400);
  }

  const p = payload as Record<string, unknown>;
  const quoteId = p.quote_id;
  if (!isUuid(quoteId)) {
    await logInbound(supabase, {
      status: "invalid_payload", http_status: 400, event, correlation_key: correlationKey,
      payload: parsed, error_message: "payload.quote_id não é UUID", source: "promogifts",
    });
    return json(req, { ok: false, error: "invalid_payload", details: { field: "payload.quote_id", reason: "expected_uuid" } }, 400);
  }

  // Dedupe
  const { data: dedupeReservation, error: dedupeErr } = await supabase
    .from("webhook_inbound_dedupe")
    .insert({ correlation_key: correlationKey!, event: event!, source: "promogifts", payload: parsed as unknown as Record<string, unknown> })
    .select("id")
    .single();

  if (dedupeErr) {
    if ((dedupeErr as { code?: string }).code === "23505") {
      await logInbound(supabase, {
        status: "duplicate_ignored", http_status: 200, event, correlation_key: correlationKey,
        external_quote_id: quoteId, payload: parsed, source: "promogifts",
      });
      return json(req, { ok: true, status: "duplicate_ignored", correlation_key: correlationKey }, 200);
    }
    console.error("[receive-quote-sync/promogifts] dedupe failed", dedupeErr);
    await logInbound(supabase, {
      status: "dedupe_failed", http_status: 500, event, correlation_key: correlationKey,
      external_quote_id: quoteId, error_message: dedupeErr.message, payload: parsed, source: "promogifts",
    });
    return json(req, { ok: false, error: "internal", request_id: requestId }, 500);
  }

  const dedupeReservationId = (dedupeReservation as { id?: string } | null)?.id;
  if (!dedupeReservationId) {
    await logInbound(supabase, {
      status: "dedupe_failed", http_status: 500, event, correlation_key: correlationKey,
      external_quote_id: quoteId, error_message: "dedupe reservation sem id", payload: parsed, source: "promogifts",
    });
    return json(req, { ok: false, error: "internal", request_id: requestId }, 500);
  }

  // Upsert em quotes_inbound
  const mirrorRow = {
    quote_id: quoteId,
    quote_number: typeof p.quote_number === "string" ? p.quote_number : null,
    status: typeof p.status === "string" ? p.status : null,
    client_id: p.client_id != null ? String(p.client_id) : null,
    client_name: typeof p.client_name === "string" ? p.client_name : null,
    total: typeof p.total === "number" && Number.isFinite(p.total) ? p.total : null,
    seller_email: typeof p.seller_email === "string" ? p.seller_email : null,
    source: "promogifts",
    source_updated_at: typeof p.updated_at === "string" ? p.updated_at : null,
    last_event: event,
    last_correlation_key: correlationKey,
    raw_payload: p,
    received_at: new Date().toISOString(),
  };

  const { error: upErr } = await supabase
    .from("quotes_inbound")
    .upsert(mirrorRow, { onConflict: "quote_id" });

  if (upErr) {
    await releaseDedupeReservation(supabase, dedupeReservationId);
    console.error("[receive-quote-sync/promogifts] upsert failed", upErr);
    await logInbound(supabase, {
      status: "upsert_failed", http_status: 500, event, correlation_key: correlationKey,
      external_quote_id: quoteId, error_message: upErr.message, payload: parsed, source: "promogifts",
    });
    return json(req, { ok: false, error: "internal", request_id: requestId }, 500);
  }

  // Reaberto no Gifts: o orçamento volta a rascunho e o cartão ao funil. Quem decide se vale é o banco.
  let situacao: string | null = null;
  if (EVENTOS_DE_SITUACAO.has(event!)) {
    const { data, error } = await supabase.rpc("orcamento_situacao_do_gifts" as never, {
      p_external_quote_id: quoteId,
      p_status: p.status ?? null,
      p_old_status: p.old_status ?? null,
      p_ocorrido_em: p.event_at ?? null,
    } as never);
    if (error) {
      // Libera a chave: o Gifts tenta de novo e o aviso não se perde.
      await releaseDedupeReservation(supabase, dedupeReservationId);
      console.error("[receive-quote-sync/promogifts] situacao failed", error);
      await logInbound(supabase, {
        status: "upsert_failed", http_status: 500, event, correlation_key: correlationKey,
        external_quote_id: quoteId, error_message: error.message, payload: parsed, source: "promogifts",
      });
      return json(req, { ok: false, error: "internal", request_id: requestId }, 500);
    }
    situacao = (data as { resultado?: string } | null)?.resultado ?? null;
  }

  await logInbound(supabase, {
    status: "processed", http_status: 200, event, correlation_key: correlationKey,
    external_quote_id: quoteId, payload: parsed, source: "promogifts",
    ...(situacao ? { error_message: `situacao: ${situacao}` } : {}),
  });

  return json(req, { ok: true, status: "processed", quote_id: quoteId, ...(situacao ? { situacao } : {}) }, 200);
}

// ─── Handler principal ─────────────────────────────────────────────────────
// `source` segue o roteamento interno: header de evento => fluxo PromoGifts, senao V4 legado.
Deno.serve(comRegistroDeEntradaWebhook(
  { source: (req) => (eventoDoCabecalho(req) ? "promogifts" : "v4") },
  withRequestId('receive-quote-sync', async (req, ctx) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: getCorsHeaders(req) });

  // S1: rate-limit por IP — 300 req / 60s (webhook legítimo raramente ultrapassa; HMAC valida acima)
  const rl = enforceRateLimit(req, { name: "receive-quote-sync", limit: 300, windowSeconds: 60, bypassAuthenticated: false });
  if (rl) return rl;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabase = supabaseUrl && serviceKey ? createClient(supabaseUrl, serviceKey) : null;

  if (req.method !== "POST") {
    await logInbound(supabase, { status: "method_not_allowed", http_status: 405, error_message: `method=${req.method}` });
    return json(req, { error: "method_not_allowed" }, 405);
  }

  if (!supabase) {
    return json(req, { error: "server_misconfigured" }, 500);
  }

  const rawBody = await readUtf8BodyWithinLimit(req, MAX_WEBHOOK_BODY_BYTES);
  if (rawBody === null) return json(req, { error: "payload_too_large" }, 413);
  const signatureHeader =
    req.headers.get("x-webhook-signature") ??
    req.headers.get("X-Webhook-Signature") ?? "";
  const headerEvent = eventoDoCabecalho(req);
  const headerCorrelation =
    req.headers.get("x-correlation-key") ?? req.headers.get("X-Correlation-Key");

  // Roteamento: presença do nome do evento no cabeçalho ⇒ fluxo PromoGifts.
  if (headerEvent) {
    return handlePromoGifts(supabase, rawBody, signatureHeader, headerEvent, headerCorrelation, ctx.requestId, req);
  }

  // Caso contrário, fluxo V4 legado.
  if (!signatureHeader) {
    await logInbound(supabase, {
      status: "missing_signature", http_status: 401,
      error_message: "x-webhook-signature header ausente", source: "v4",
    });
    return json(req, { error: "missing_signature" }, 401);
  }
  return handleV4(supabase, rawBody, signatureHeader, req);
  }),
));
