// SEC-07 — CORS allowlist.
//
// Estratégia:
//  • `ALLOWED_ORIGINS` (env, opcional): lista separada por vírgula com origens
//     permitidas. Aceita curingas de subdomínio (`*.lovable.app`,
//     `https://*.example.com`).
//  • Sem `ALLOWED_ORIGINS` → `DEFAULT_ALLOWED_ORIGINS` abaixo (produção Vercel
//     + domínio customizado + previews Lovable + localhost de dev). Nunca
//     mais `*`: ambiente sem o secret configurado já nascia wildcard, o que
//     anulava o endurecimento — ver docs/RUNBOOK.md para o valor de produção.
//  • Se o request enviar `Origin` que casa com a allowlist → devolve aquela
//     origem exata e `Vary: Origin` (correto para caches).
//  • Se enviar `Origin` fora da allowlist → responde com a primeira origem
//     configurada. Isso NÃO abre a porta: o browser rejeita o preflight se o
//     Origin recebido não bate com o enviado.
//
// Todas as edge functions devem importar `getCorsHeaders(req)` para o CORS
// dinâmico. `corsHeaders` continua exportado como valor estático para calls
// server-to-server (webhooks pg_cron, health probes, testes Deno).

// Origens permitidas quando `ALLOWED_ORIGINS` não está configurado: os
// domínios reais do app (docs/RUNBOOK.md, IDENTIDADE_BANCO) e os endereços
// de dev local do Vite.
const DEFAULT_ALLOWED_ORIGINS = [
  "https://promochampions.com.br",
  "https://www.promochampions.com.br",
  "https://*.promobrindes.com.br",
  "https://champions.gift.app.br",
  "https://promo-champions-v2-1.vercel.app",
  "https://promo-champions-v2-1*.vercel.app",
  "http://localhost:*",
  "http://127.0.0.1:*",
  "http://localhost",
  "http://127.0.0.1",
];

const STATIC_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-request-id, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

function parseAllowlist(): string[] {
  let raw: string | undefined;
  try {
    raw = (globalThis as unknown as { Deno?: { env?: { get(k: string): string | undefined } } })
      .Deno?.env?.get?.("ALLOWED_ORIGINS");
  } catch {
    // Testes in-process e runtimes sem permissão de ambiente mantêm o
    // fallback compatível em vez de falhar ao construir uma resposta.
    return [];
  }
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function resolveAllowlist(): string[] {
  const configured = parseAllowlist();
  return configured.length > 0 ? configured : DEFAULT_ALLOWED_ORIGINS;
}

/**
 * Padrões de origem que o SERVIDOR aceita (env `ALLOWED_ORIGINS` ou o default
 * acima). Exportado para que outras camadas decidam a partir da mesma fonte em
 * vez de confiar em valor vindo do cliente — ver `rpIdsPermitidos` em
 * `webauthn-helpers.ts`.
 */
export function allowedOriginPatterns(): string[] {
  return resolveAllowlist();
}

export function matchOrigin(origin: string, pattern: string): boolean {
  if (pattern === "*") return true;
  if (pattern === origin) return true;
  if (!pattern.includes("*")) return false;

  // Para padrões sem esquema, `*.lovable.app` significa subdomínios HTTP(S).
  // Escapamos cada segmento antes de inserir o curinga; escapar o padrão
  // inteiro e só depois procurar `\\*` deixava o asterisco cru e causava
  // `SyntaxError: Nothing to repeat` em tempo de execução.
  const withScheme = /^(https?):\/\//i.exec(pattern);
  const protocol = withScheme ? withScheme[1].toLowerCase() : "https?";
  const hostPattern = withScheme ? pattern.slice(withScheme[0].length) : pattern;
  const escapedHost = hostPattern
    .split("*")
    .map((part) => part.replace(/[|\\{}()[\]^$+?.]/g, "\\$&"))
    .join("[^/]*");

  return new RegExp(`^${protocol}://${escapedHost}$`, "i").test(origin);
}

/** Compute CORS headers scoped to the incoming request. */
export function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  const allowlist = resolveAllowlist();

  let allowOrigin: string;
  if (origin && allowlist.some((p) => matchOrigin(origin, p))) {
    allowOrigin = origin;
  } else {
    // Server-to-server (no Origin) or unlisted origin → fall back to the first
    // configured allowed origin. Browsers with a mismatching Origin reject the
    // preflight response, so this remains safe.
    allowOrigin = allowlist[0];
  }

  const headers: Record<string, string> = {
    ...STATIC_HEADERS,
    "Access-Control-Allow-Origin": allowOrigin,
  };
  headers["Vary"] = "Origin";
  return headers;
}

/**
 * Static CORS headers preserved for backward compatibility. New code should
 * prefer `getCorsHeaders(req)` for a per-request allowlist match.
 */
export const corsHeaders: Record<string, string> = {
  ...STATIC_HEADERS,
  "Access-Control-Allow-Origin": "*",
};
