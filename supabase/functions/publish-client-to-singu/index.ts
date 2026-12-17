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

import type { SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { getCorsHeaders } from "../_shared/cors.ts";
import { getServiceClient } from "../_shared/auth-client.ts";
import { errorEnvelope, jsonResponse } from "../_shared/http-envelope.ts";
import {
  getUserClient,
  requireAdmin,
  type AuthenticatedContext,
} from "../_shared/auth-client.ts";
import { fetchWithTimeout } from "../_shared/fetch-with-timeout.ts";
import { withRequestId, logWithRequestId } from "../_shared/request-id.ts";
import {
  collectErrors,
  type ValidationError,
  validateString,
  validationErrorResponse,
} from "../_shared/validation.ts";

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
  mirrorError?: string;
}

export const NAME_MAX = 200;
export const CONTACT_FIELD_MAX = 254;

export interface NormalizeResult {
  client: IncomingClient | null;
  errors: ValidationError[];
}

export function normalize(raw: unknown): NormalizeResult {
  if (raw === null || typeof raw !== "object") {
    return {
      client: null,
      errors: [{ field: "records", message: "registro deve ser um objeto" }],
    };
  }
  const r = raw as Record<string, unknown>;
  // `validateString` trata "" como ausente, nao "   ": o nome e aparado antes
  // de validar para que so espacos conte como obrigatorio faltando.
  const name = typeof r.name === "string" ? r.name.trim() : r.name;
  // Campos opcionais aceitam null/ausente: `validateString` so acusa o que foi
  // enviado com tipo ou tamanho invalido.
  const errors = collectErrors([
    validateString(name, "name", { required: true, maxLength: NAME_MAX }),
    validateString(r.email, "email", { maxLength: CONTACT_FIELD_MAX }),
    validateString(r.phone, "phone", { maxLength: CONTACT_FIELD_MAX }),
    validateString(r.company, "company", { maxLength: NAME_MAX }),
  ]);
  if (errors.length > 0) return { client: null, errors };

  const trim = (v: unknown): string | null =>
    typeof v === "string" && v.trim() ? v.trim() : null;
  return {
    client: {
      name: (name as string),
      email: trim(r.email),
      phone: trim(r.phone),
      company: trim(r.company),
    },
    errors: [],
  };
}

/**
 * Espelho local do cadastro em `public.clients`.
 *
 * O Singu e a fonte da verdade, mas o CRM deste sistema le `public.clients`
 * (hook `useClients`, Kanban, mapa) e nao existe sincronizacao Singu->clients
 * no repo: sem isto, o cliente importado nunca aparece na tela. O insert e
 * best-effort e NUNCA derruba a publicacao no Singu -- a falha volta em
 * `mirrorError` para o operador saber que o cadastro existe mas nao aparece aqui.
 *
 * Nao usa upsert: violar `ux_clients_email`/`ux_clients_phone` (contra
 * cadastro inativo ou com normalizacao diferente) tem que virar aviso, nao
 * erro de lote.
 */
export async function mirrorToClients(
  admin: SupabaseClient,
  c: IncomingClient,
): Promise<string | undefined> {
  const { error } = await admin.from("clients").insert({
    name: c.name,
    email: c.email,
    phone: c.phone,
    company: c.company,
    lead_source: "importacao",
  });
  if (!error) return undefined;
  if (error.code === "23505") return "cadastro ja existe no CRM local";
  return error.message ?? "falha ao espelhar no CRM local";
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
    return errorEnvelope("BAD_REQUEST", "method_not_allowed", {
      status: 405,
      requestId: ctx.requestId,
    });
  }

  let auth: AuthenticatedContext;
  try {
    auth = await getUserClient(req);
  } catch {
    return errorEnvelope("UNAUTHORIZED", "unauthorized", { requestId: ctx.requestId });
  }
  try {
    await requireAdmin(auth);
  } catch {
    return errorEnvelope("FORBIDDEN", "forbidden", { requestId: ctx.requestId });
  }

  const baseUrl = (Deno.env.get("SINGU_API_URL") ?? "").replace(/\/+$/, "");
  const apiKey = Deno.env.get("SINGU_API_KEY") ?? "";
  if (!baseUrl || !apiKey) {
    logWithRequestId("warn", "publish-client-to-singu", ctx.requestId, "singu_not_configured");
    return errorEnvelope(
      "INTERNAL_ERROR",
      "Cadastro oficial de clientes e o Singu. Configure SINGU_API_URL e SINGU_API_KEY.",
      { status: 503, requestId: ctx.requestId, details: { error: "singu_not_configured" } },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return errorEnvelope("BAD_REQUEST", "invalid_json", { requestId: ctx.requestId });
  }
  const rawList = (rawBody as { records?: unknown })?.records;
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return errorEnvelope("BAD_REQUEST", "records_required", { requestId: ctx.requestId });
  }
  if (rawList.length > MAX_RECORDS) {
    return errorEnvelope("BAD_REQUEST", "too_many_records", {
      requestId: ctx.requestId,
      details: { max: MAX_RECORDS },
    });
  }

  const normalized = rawList.map(normalize);
  const fieldErrors = normalized.flatMap((n) => n.errors);
  if (fieldErrors.length > 0) {
    return validationErrorResponse(fieldErrors.slice(0, 20), getCorsHeaders(req));
  }
  const clients = normalized
    .map((n) => n.client)
    .filter((c): c is IncomingClient => c !== null);
  const skipped = rawList.length - clients.length;
  if (clients.length === 0) {
    return errorEnvelope("BAD_REQUEST", "no_valid_records", {
      requestId: ctx.requestId,
      details: { skipped },
    });
  }

  // clients tem RLS de leitura/escrita por usuario; o espelho roda como
  // servico porque a RLS da tabela nao distingue admin de vendedor na escrita.
  const admin = getServiceClient("espelho do cadastro importado em public.clients");
  const results = await mapWithConcurrency(clients, CONCURRENCY, async (c) => {
    const r = await publishOne(baseUrl, apiKey, c);
    // so espelha o que entrou no Singu: o CRM nao pode ter cliente que o
    // dono do dado (Singu) recusou.
    if (r.ok) {
      const mirrorError = await mirrorToClients(admin, c);
      if (mirrorError) return { ...r, mirrorError };
    }
    return r;
  });
  const failed = results.filter((r) => !r.ok);
  const semEspelho = results.filter((r) => r.ok && r.mirrorError);

  logWithRequestId(
    "info",
    "publish-client-to-singu",
    ctx.requestId,
    "lote_publicado",
    {
      publicados: results.length - failed.length,
      falhas: failed.length,
      ignorados: skipped,
      sem_espelho_local: semEspelho.length,
    },
    auth.userId,
  );

  if (results.length > 0 && failed.length === results.length) {
    return errorEnvelope("UPSTREAM_ERROR", "singu_rejected_all", {
      requestId: ctx.requestId,
      details: { total: results.length, failures: failed.slice(0, 20) },
    });
  }

  // 207 (Partial Content) nao tem codigo de erro no envelope: o sucesso
  // parcial vai em `data`, com a lista de falhas.
  return jsonResponse(
    {
      success: failed.length === 0,
      total: results.length,
      published: results.length - failed.length,
      failed: failed.length,
      skipped,
      mirrored: results.length - failed.length - semEspelho.length,
      mirrorFailed: semEspelho.length,
      failures: failed.slice(0, 20),
      mirrorFailures: semEspelho.slice(0, 20).map((r) => ({
        name: r.name,
        error: r.mirrorError,
      })),
    },
    { status: failed.length === 0 ? 200 : 207, requestId: ctx.requestId },
  );
}));