// A pergunta digitada (campo `question` do contrato) chega ao modelo. Sobe o handler real,
// com o banco e a IA falsos no lugar do fetch.
import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";

const BASE = "http://supabase.teste";
// Ambiente simulado: os clients só precisam de um valor não vazio.
Deno.env.get = (nome: string) =>
  nome.startsWith("SUPABASE_") ? BASE : nome === "DEEPSEEK_API_KEY" ? "chave-ia-de-teste" : undefined;

type Handler = (req: Request) => Promise<Response>;
let handler: Handler | undefined;
const servir = Deno.serve;
Deno.serve = ((h: Handler) => {
  handler = h;
  return {};
}) as unknown as typeof Deno.serve;
await import("./index.ts");
Deno.serve = servir;

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

async function perguntar(corpo: unknown, cabecalho: Record<string, string> = { Authorization: "Bearer token" }) {
  let enviado = "";
  const real = globalThis.fetch;
  globalThis.fetch = (async (entrada: RequestInfo | URL, opcoes?: RequestInit) => {
    const req = new Request(entrada, opcoes);
    const url = new URL(req.url);
    if (url.pathname === "/auth/v1/user") return json({ id: "u1", role: "authenticated" });
    if (url.hostname === "api.deepseek.com") {
      enviado = (await req.json()).messages[1].content;
      return json({ choices: [{ message: { content: "Ligue para a Acme." } }] });
    }
    return json([]);
  }) as typeof fetch;
  try {
    const res = await handler!(
      new Request(`${BASE}/functions/v1/ai-copilot`, { method: "POST", headers: cabecalho, body: JSON.stringify(corpo) }),
    );
    return { status: res.status, corpo: await res.json(), enviado };
  } finally {
    globalThis.fetch = real;
  }
}
const teste = (name: string, fn: () => Promise<void>) => Deno.test({ name, fn, sanitizeOps: false, sanitizeResources: false });

teste("a pergunta vai para a IA como dado, com e sem action", async () => {
  for (const action of ["quick_answer", undefined]) {
    const r = await perguntar({ context: { page: "/painel" }, action, question: "Quem ligo primeiro?" });
    assertEquals([r.status, r.corpo], [200, { suggestion: "Ligue para a Acme." }]);
    assertStringIncludes(r.enviado, "<dados>Quem ligo primeiro?</dados>");
  }
});

teste("sem token, o erro sai no envelope", async () => {
  const r = await perguntar({ context: { page: "/painel" } }, {});
  assertEquals([r.status, r.corpo.ok, r.corpo.error.code], [401, false, "UNAUTHORIZED"]);
});
