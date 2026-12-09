// Ponte de cadastro de cliente: Champions -> Singu (fonte da verdade).
//
// O Singu (pgxfvjmuubtbowutlide) e o cadastro oficial de empresas e contatos do
// ecossistema; o ERP Promo Gifts e a fonte dos produtos. O Champions guarda
// apenas o que e dele (deals, forecast, CS, gamificacao). Ate aqui o
// `clientService.importClients` fazia INSERT direto em public.clients, criando
// um segundo cadastro que divergia do Singu.
//
// Esta funcao substitui esse INSERT: valida o arquivo ja interpretado pelo
// front e publica cada cliente no Singu via API (mesmo padrao de
// `notify-v4-quote-status`: HTTP autenticado por secret, nunca acesso direto
// ao banco de outro projeto).
//
// Secrets: SINGU_API_URL, SINGU_API_KEY.
// Sem os secrets a funcao responde 503 e NAO grava nada — falha explicita em
// vez de recriar o cadastro paralelo silenciosamente.

import { getCorsHeaders } from "../_shared/cors.ts";
import {
  getUserClient,
  requireAdmin,
  type AuthenticatedContext,
} from "../_shared/auth-client.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import { withRequestId, logWithRequestId } from "../_shared/request-id.ts";

const SINGU_TIMEOUT_MS = 15_000;
const MAX_RECORDS = 2_000;
const CONCURRENCY = 5;

interface IncomingClient {
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
}

interface PublishResult {
  name: string;
  ok: boolean;
  status: number;
  error?: string;
}

function json(req: Request, status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
  });
}

function normalize(raw: unknown): IncomingClient | null {
  if (raw === null || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = typeof r.name === "string" ? r.name.trim() : "";
  if (!name) return null;
  const pick = (k: string): string | null => {
    const v = r[k];
    if (typeof v !== "string") return null;
    const t = v.trim();
    return t ? t : null;
  };
  return { name, email: pick("email"), phone: pick("phone"), company: pick("company") };
}

async function publishOne(
  baseUrl: string,
  apiKey: string,
  client: IncomingClient,
): Promise<PublishResult> {
  try {
    const resp = await fetchWithTimeout(
      `${baseUrl}/rest/v1/rpc/upsert_company_from_champion`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          p_name: client.company ?? client.name,
          p_contact_name: client.name,
          p_email: client.email,
          p_phone: client.phone,
          p_source: "promo-champions",
        }),
      },
      SINGU_TIMEOUT_MS,
    );
    if (!resp.ok) {
      const detail = (await resp.text()).slice(0, 300);
      return { name: client.name, ok: false, status: resp.status, error: detail };
    }
    return { name: client.name, ok: true, status: resp.status };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { name: client.name, ok: false, status: 0, error: msg };
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = cursor++;
      if (i >= items.length) return;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

Deno.serve(withRequestId("publish-client-to-singu", async (req, ctx) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeaders(req) });
  }
  if (req.method !== "POST") {
    return json(req, 405, { success: false, error: "method_not_allowed" });
  }

  let auth: AuthenticatedContext;
  try {
    auth = await getUserClient(req);
  } catch {
    return json(req, 401, { success: false, error: "unauthorized" });
  }
  try {
    await requireAdmin(auth);
  } catch {
    return json(req, 403, { success: false, error: "forbidden" });
  }

  const baseUrl = (Deno.env.get("SINGU_API_URL") ?? "").replace(/\/+$/, "");
  const apiKey = Deno.env.get("SINGU_API_KEY") ?? "";
  if (!baseUrl || !apiKey) {
    logWithRequestId("warn", "publish-client-to-singu", ctx.requestId, "singu_not_configured");
    return json(req, 503, {
      success: false,
      error: "singu_not_configured",
      message: "Cadastro oficial de clientes e o Singu. Configure SINGU_API_URL e SINGU_API_KEY.",
    });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return json(req, 400, { success: false, error: "invalid_json" });
  }
  const rawList = (rawBody as { records?: unknown })?.records;
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return json(req, 400, { success: false, error: "records_required" });
  }
  if (rawList.length > MAX_RECORDS) {
    return json(req, 400, { success: false, error: "too_many_records", max: MAX_RECORDS });
  }

  const clients = rawList.map(normalize).filter((c): c is IncomingClient => c !== null);
  const skipped = rawList.length - clients.length;
  if (clients.length === 0) {
    return json(req, 400, { success: false, error: "no_valid_records", skipped });
  }

  const results = await mapWithConcurrency(clients, CONCURRENCY, (c) =>
    publishOne(baseUrl, apiKey, c)
  );
  const failed = results.filter((r) => !r.ok);

  logWithRequestId(
    "info",
    "publish-client-to-singu",
    ctx.requestId,
    "lote_publicado",
    { publicados: results.length - failed.length, falhas: failed.length, ignorados: skipped },
    auth.userId,
  );

  const status = failed.length === 0 ? 200 : failed.length === results.length ? 502 : 207;
  return json(req, status, {
    success: failed.length === 0,
    total: results.length,
    published: results.length - failed.length,
    failed: failed.length,
    skipped,
    failures: failed.slice(0, 20),
  });
}));