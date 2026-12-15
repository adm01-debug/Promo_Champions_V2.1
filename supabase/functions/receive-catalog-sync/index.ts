// receive-catalog-sync — espelho do catalogo do Promo Gifts V4 no Champions.
//
// Fonte da verdade dos produtos e das tecnicas de personalizacao e o ERP
// Promo Gifts V4 (doufsxqlfjyuvxuezpln). O Champions so replica, exatamente
// como o Singu ja faz em `sync-product-catalog`: sem isso a tela de produtos
// e a recomendacao trabalham sobre uma copia que envelhece.
//
// Contrato (mesmo padrao de receive-quote-sync, fluxo PromoGifts):
//   POST /functions/v1/receive-catalog-sync
//   Header x-webhook-signature: sha256=<hex do HMAC-SHA256 do corpo cru>
//   Body: { event, payload: { products: [...] }, correlation_key? }
//   Secret: CATALOG_SYNC_WEBHOOK_SECRET
//
// Idempotencia: upsert por `sku` (chave natural). Produto marcado com
// `is_deleted: true` recebe soft-delete (deleted_at), preservando historico de
// vendas ligado ao produto.

import { getCorsHeaders } from "../_shared/cors.ts";
import { errorEnvelope, jsonResponse } from "../_shared/http-envelope.ts";
import { getServiceClient } from "../_shared/auth-client.ts";
import { withRequestId, logWithRequestId } from "../_shared/request-id.ts";
import { readUtf8BodyWithinLimit } from "../_shared/request-body.ts";
import {
  collectErrors,
  validateArray,
  validateNumber,
  validateString,
} from "../_shared/validation.ts";

const encoder = new TextEncoder();
const MAX_BODY_BYTES = 1024 * 1024;
const MAX_PRODUCTS = 2_000;

interface IncomingProduct {
  sku: string;
  name?: string | null;
  description?: string | null;
  category_name?: string | null;
  sale_price?: number | string | null;
  stock_quantity?: number | null;
  is_deleted?: boolean | null;
  order_count?: number | null;
}

export interface UpsertRow {
  sku: string;
  name: string;
  category: string;
  price: number;
  stock_quantity: number;
  description: string | null;
  sales_count: number;
  deleted_at: string | null;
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

function toNumber(value: number | string | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export function toRow(raw: unknown): UpsertRow | null {
  if (raw === null || typeof raw !== "object") return null;
  const p = raw as IncomingProduct;
  const sku = typeof p.sku === "string" ? p.sku.trim() : "";
  if (!sku) return null;
  const name = typeof p.name === "string" && p.name.trim() ? p.name.trim() : sku;
  const category = typeof p.category_name === "string" && p.category_name.trim()
    ? p.category_name.trim()
    : "Sem categoria";
  return {
    sku,
    name,
    category,
    price: toNumber(p.sale_price),
    stock_quantity: Math.max(0, Math.trunc(toNumber(p.stock_quantity))),
    description: typeof p.description === "string" ? p.description : null,
    sales_count: Math.trunc(toNumber(p.order_count)),
    deleted_at: p.is_deleted === true ? new Date().toISOString() : null,
  };
}
Deno.serve(withRequestId("receive-catalog-sync", async (req, ctx) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeaders(req) });
  }
  if (req.method !== "POST") {
    return errorEnvelope("BAD_REQUEST", "method_not_allowed", {
      status: 405,
      requestId: ctx.requestId,
    });
  }

  const rawBody = await readUtf8BodyWithinLimit(req, MAX_BODY_BYTES);
  if (rawBody === null) {
    return errorEnvelope("BAD_REQUEST", "payload_too_large", {
      status: 413,
      requestId: ctx.requestId,
    });
  }

  const secret = Deno.env.get("CATALOG_SYNC_WEBHOOK_SECRET") ?? "";
  if (!secret) {
    logWithRequestId("error", "receive-catalog-sync", ctx.requestId, "secret_not_configured");
    return errorEnvelope("INTERNAL_ERROR", "secret_not_configured", {
      status: 503,
      requestId: ctx.requestId,
      details: {
        hint: "Configure CATALOG_SYNC_WEBHOOK_SECRET no Promo Champions",
      },
    });
  }

  const signatureHeader = req.headers.get("x-webhook-signature") ?? "";
  if (!signatureHeader) {
    return errorEnvelope("UNAUTHORIZED", "hmac_missing", { requestId: ctx.requestId });
  }
  const expected = await hmacSha256Hex(secret, rawBody);
  const provided = (signatureHeader.startsWith("sha256=")
    ? signatureHeader.slice("sha256=".length)
    : signatureHeader).toLowerCase();
  if (!timingSafeEqual(expected, provided)) {
    logWithRequestId("warn", "receive-catalog-sync", ctx.requestId, "hmac_mismatch");
    return errorEnvelope("UNAUTHORIZED", "hmac_mismatch", { requestId: ctx.requestId });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return errorEnvelope("BAD_REQUEST", "invalid_json", { requestId: ctx.requestId });
  }

  const envelope = (parsed ?? {}) as { event?: unknown; payload?: { products?: unknown } };
  const rawList = envelope.payload?.products;

  // Valida o envelope e cada produto antes de qualquer escrita. O gate
  // `scripts/lint-input-validation.ts` exige esta checagem explicita.
  const errors = collectErrors([
    validateString(envelope.event, "event", { required: true, maxLength: 120 }),
    validateArray(rawList, "payload.products", { required: true, maxLength: MAX_PRODUCTS }),
  ]);
  const list = Array.isArray(rawList) ? rawList : [];
  list.slice(0, MAX_PRODUCTS).forEach((item, i) => {
    if (item === null || typeof item !== "object") {
      errors.push({ field: `payload.products[${i}]`, message: "deve ser um objeto" });
      return;
    }
    const p = item as IncomingProduct;
    const itemErrors = collectErrors([
      validateString(p.sku, `payload.products[${i}].sku`, { required: true, maxLength: 120 }),
      validateString(p.name, `payload.products[${i}].name`, { maxLength: 500 }),
      validateNumber(p.sale_price, `payload.products[${i}].sale_price`, { min: 0 }),
      // D063: estoque negativo viola o CHECK products_stock_positive e derrubaria
      // o lote inteiro com 500. Recusa na validação, com o SKU apontado.
      validateNumber(p.stock_quantity, `payload.products[${i}].stock_quantity`, {
        integer: true,
        min: 0,
      }),
    ]);
    errors.push(...itemErrors);
  });
  if (errors.length > 0) {
    return errorEnvelope("BAD_REQUEST", "validation_failed", {
      requestId: ctx.requestId,
      details: errors,
    });
  }

  const rows = list.map(toRow).filter((r): r is UpsertRow => r !== null);
  const skipped = list.length - rows.length;
  if (rows.length === 0) {
    return errorEnvelope("BAD_REQUEST", "no_valid_products", {
      requestId: ctx.requestId,
      details: { skipped },
    });
  }

  // Job de sistema, sem usuario chamador: precisa bypassar RLS para gravar o
  // espelho em public.products. A autenticacao ja foi feita pelo HMAC acima.
  const sb = getServiceClient("receive-catalog-sync: espelho do catalogo V4");
  const { error } = await sb
    .from("products")
    .upsert(rows, { onConflict: "sku" });
  if (error) {
    logWithRequestId("error", "receive-catalog-sync", ctx.requestId, "upsert_failed", {
      details: error.message,
    });
    return errorEnvelope("INTERNAL_ERROR", "upsert_failed", {
      requestId: ctx.requestId,
      details: { message: error.message },
    });
  }

  logWithRequestId("info", "receive-catalog-sync", ctx.requestId, "catalogo_espelhado", {
    recebidos: rows.length,
    ignorados: skipped,
    evento: typeof envelope.event === "string" ? envelope.event : null,
  });
  return jsonResponse(
    { status: "processed", received: rows.length, skipped },
    { requestId: ctx.requestId },
  );
}));