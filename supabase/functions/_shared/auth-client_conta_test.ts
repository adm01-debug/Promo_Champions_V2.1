// Conta desativada não passa pelo autenticador das funções; banco sem resposta não derruba ninguém.
import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { getUserClient, UnauthorizedError } from "./auth-client.ts";

Deno.env.set("SUPABASE_URL", "http://supabase.teste");
Deno.env.set("SUPABASE_ANON_KEY", "chave-publica-de-teste");
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

async function com(conta: () => Response, fn: (req: Request) => Promise<void>) {
  const real = globalThis.fetch;
  globalThis.fetch = ((entrada: RequestInfo | URL, opcoes?: RequestInit) =>
    Promise.resolve(
      new Request(entrada, opcoes).url.includes("/auth/v1/user")
        ? json({ id: "u1", role: "authenticated", email: "a@b.c" })
        : conta(),
    )) as typeof fetch;
  try {
    await fn(new Request("http://x", { headers: { Authorization: "Bearer t" } }));
  } finally {
    globalThis.fetch = real;
  }
}
const teste = (name: string, fn: () => Promise<void>) => Deno.test({ name, fn, sanitizeOps: false, sanitizeResources: false });

teste("conta desativada é recusada", () =>
  com(() => json({ code: "PT403", message: "[CONTA_DESATIVADA]" }, 403), async (req) => {
    await assertRejects(() => getUserClient(req), UnauthorizedError, "account_disabled");
  }));

teste("conta ativa, banco sem a conferência e banco fora do ar seguem como antes", async () => {
  for (const conta of [() => new Response(null, { status: 204 }), () => json({ code: "PGRST202" }, 404), () => json({ code: "57014" }, 500)]) {
    await com(conta, async (req) => assertEquals((await getUserClient(req)).userId, "u1"));
  }
});
