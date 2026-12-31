// Filtro fora do formato era pulado em silêncio (a operação alcançava mais linhas) e exceção voltava no corpo
// do 500. Sobe o handler real com o Supabase local e o externo falsos no fetch.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const BASE = "http://supabase.teste";
const EXTERNO = "http://externo.teste";

type Handler = (req: Request) => Promise<Response>;
let handler: Handler | undefined;
const original = Deno.serve;
Deno.serve = ((h: Handler) => {
  handler = h;
  return {};
}) as unknown as typeof Deno.serve;
await import("./index.ts");
Deno.serve = original;

async function chamar(corpo: unknown, urlExterna = EXTERNO) {
  Deno.env.set("SUPABASE_URL", BASE);
  Deno.env.set("SUPABASE_ANON_KEY", "chave-anon-de-teste");
  Deno.env.set("EXTERNAL_SUPABASE_URL", urlExterna);
  Deno.env.set("EXTERNAL_SUPABASE_ANON_KEY", "chave-externa-de-teste");
  const chamadasExternas: string[] = [];
  const fetchReal = globalThis.fetch;
  globalThis.fetch = ((alvo: Request | URL | string) => {
    const url = String(alvo instanceof Request ? alvo.url : alvo);
    // A barra fecha o host: sem ela, "externo.teste.outro.dominio" tambem casaria.
    if (url.startsWith(`${EXTERNO}/`)) chamadasExternas.push(url);
    if (url.includes("/auth/v1/user")) return Promise.resolve(Response.json({ id: "u1", role: "authenticated" }));
    if (url.includes("is_admin_or_manager")) return Promise.resolve(Response.json(true));
    return Promise.resolve(Response.json([]));
  }) as typeof fetch;
  try {
    const r = await handler!(
      new Request(`${BASE}/functions/v1/external-db-bridge`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
        body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
      }),
    );
    return { status: r.status, corpo: await r.json(), chamadasExternas };
  } finally {
    globalThis.fetch = fetchReal;
    Deno.env.delete("EXTERNAL_SUPABASE_URL");
    Deno.env.delete("EXTERNAL_SUPABASE_ANON_KEY");
  }
}

const opcoes = { sanitizeOps: false, sanitizeResources: false };

Deno.test({ ...opcoes, name: "filtro valido continua chegando ao banco externo", fn: async () => {
  const r = await chamar({ operation: "select", table: "clients", filters: [{ type: "eq", column: "name", value: "Ana" }] });
  assertEquals([r.status, r.chamadasExternas.length], [200, 1]);
  assertEquals(new URL(r.chamadasExternas[0]).searchParams.get("name"), "eq.Ana");
} });

Deno.test({ ...opcoes, name: "filtro fora do formato e recusado antes de consultar ou alterar", fn: async () => {
  const casos = [
    [{ operation: "select", table: "clients", filters: [{ type: "equals", column: "name", value: "Ana" }] }, "filters.0.type"],
    [{ operation: "select", table: "clients", filters: "name=Ana" }, "filters"],
    [{ operation: "select", table: "clients", filters: [{ type: "eq", value: "Ana" }] }, "filters.0.column"],
    [{ operation: "select", table: "clients", filters: [{ type: "in", column: "name", value: "Ana" }] }, "filters.0.value"],
    [{ operation: "delete", table: "clients", filters: [{ type: "in", column: "id", value: ["1"] }] }, "filters.0.type"],
  ] as const;
  for (const [pedido, campo] of casos) {
    const r = await chamar(pedido);
    assertEquals([r.status, r.corpo.error.code, r.corpo.error.fields[0].field, r.chamadasExternas], [422, "VALIDATION_ERROR", campo, []]);
  }
} });

Deno.test({ ...opcoes, name: "JSON quebrado e 400, nao 500 com a mensagem da excecao", fn: async () => {
  const r = await chamar("{quebrado");
  assertEquals([r.status, r.corpo.error.code, r.corpo.error.message], [400, "BAD_REQUEST", "O corpo deve ser um objeto JSON"]);
} });

Deno.test({ ...opcoes, name: "falha inesperada nao devolve a mensagem da excecao", fn: async () => {
  const r = await chamar({ operation: "select", table: "clients" }, "endereco-invalido");
  assertEquals([r.status, r.corpo.ok, r.corpo.error], [500, false, { code: "INTERNAL_ERROR", message: "internal_error" }]);
} });
