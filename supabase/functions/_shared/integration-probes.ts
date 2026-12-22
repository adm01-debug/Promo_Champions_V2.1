// Sondas de conexão de integração, extraídas de `test-integration-connection`
// para que o teste manual (um clique, uma conexão) e o job de lote
// (`run-integration-autotests`) usem exatamente o mesmo caminho de prova.
//
// Nada aqui mudou de comportamento na extração: as cinco sondas e a guarda de
// URL são as mesmas que rodavam em produção no teste manual.

export function isSafeExternalUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const privateIpv4 =
      /^(?:10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[0-1])\.)/;
    return (
      url.protocol === "https:" &&
      host !== "localhost" &&
      host !== "::1" &&
      !host.endsWith(".localhost") &&
      !privateIpv4.test(host)
    );
  } catch {
    return false;
  }
}

export type IntegrationKind =
  | "database"
  | "bitrix24"
  | "n8n"
  | "mcp"
  | "webhook"
  | "other";

export interface ConnectionRow {
  id: string;
  kind: IntegrationKind;
  label: string;
  config: Record<string, unknown>;
}

async function probeDatabase(cfg: Record<string, unknown>) {
  const url = String(cfg.url ?? "");
  const key = String(cfg.anon_key ?? Deno.env.get("EXTERNAL_SUPABASE_ANON_KEY") ?? "");
  const table = String(cfg.test_table ?? "salespeople");
  if (!url || !key) throw new Error("Missing url or anon_key");
  if (!isSafeExternalUrl(url)) throw new Error("URL not allowed: must be https and not a private/local address");
  const r = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${table}?select=*&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  await r.json();
}

async function probeN8n(cfg: Record<string, unknown>) {
  const baseUrl = String(cfg.base_url ?? "").replace(/\/$/, "");
  const apiKey = String(cfg.api_key ?? Deno.env.get(String(cfg.api_key_secret ?? "N8N_API_KEY")) ?? "");
  if (!baseUrl) throw new Error("Missing base_url");
  if (!isSafeExternalUrl(baseUrl)) throw new Error("URL not allowed: must be https and not a private/local address");
  const r = await fetch(`${baseUrl}/healthz`, {
    headers: apiKey ? { "X-N8N-API-KEY": apiKey } : {},
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  await r.text();
}

async function probeMcp(cfg: Record<string, unknown>) {
  const url = String(cfg.url ?? "");
  const auth = cfg.auth_header ? String(cfg.auth_header) : null;
  if (!url) throw new Error("Missing url");
  if (!isSafeExternalUrl(url)) throw new Error("URL not allowed: must be https and not a private/local address");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (auth) headers.Authorization = auth;
  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "lovable-probe", version: "1.0" } },
  });
  const r = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(10000) });
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${text.slice(0, 200)}`);
}

async function probeWebhook(cfg: Record<string, unknown>) {
  const url = String(cfg.url ?? "");
  if (!url) throw new Error("Missing url");
  if (!isSafeExternalUrl(url)) throw new Error("URL not allowed: must be https and not a private/local address");
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Webhook-Event": "test.ping" },
    body: JSON.stringify({ event: "test.ping", at: new Date().toISOString() }),
    signal: AbortSignal.timeout(8000),
  });
  await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
}

async function probeBitrix(_cfg: Record<string, unknown>) {
  // Reuse internal bitrix24-oauth status endpoint
  const url = `${Deno.env.get("SUPABASE_URL")}/functions/v1/bitrix24-oauth`;
  const r = await fetch(url, {
    headers: { Authorization: `Bearer ${Deno.env.get("SUPABASE_ANON_KEY")}` },
    signal: AbortSignal.timeout(8000),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data?.connected) throw new Error("Bitrix24 not connected");
}

export interface ProbeOutcome {
  status: "success" | "failure";
  latency_ms: number;
  error: string | null;
}

/**
 * Executa a sonda da conexão e devolve o resultado já pronto para virar linha
 * em `integration_health_checks`. Nunca lança: falha de sonda é resultado, não
 * exceção — é o que permite o job de lote seguir para a próxima conexão.
 */
export async function runConnectionProbe(conn: ConnectionRow): Promise<ProbeOutcome> {
  const cfg = (conn.config ?? {}) as Record<string, unknown>;
  const start = Date.now();
  let status: "success" | "failure" = "success";
  let error: string | null = null;

  try {
    switch (conn.kind) {
      case "database": await probeDatabase(cfg); break;
      case "bitrix24": await probeBitrix(cfg); break;
      case "n8n": await probeN8n(cfg); break;
      case "mcp": await probeMcp(cfg); break;
      case "webhook": await probeWebhook(cfg); break;
      default: throw new Error(`Unsupported kind: ${conn.kind}`);
    }
  } catch (e) {
    status = "failure";
    error = e instanceof Error ? e.message : String(e);
  }

  return { status, latency_ms: Date.now() - start, error };
}
