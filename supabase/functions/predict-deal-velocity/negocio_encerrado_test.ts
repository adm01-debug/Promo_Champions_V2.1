// Negócio já decidido (ganho ou perdido, em qualquer grafia) não recebe previsão de fechamento.
// Sobe o handler real, com o banco falso no lugar do fetch.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const BASE = "http://supabase.teste";
// Ambiente simulado: os clients só precisam de um valor não vazio.
// Sem chave de IA: a previsão fica só na heurística.
Deno.env.get = (nome: string) => (nome.startsWith("SUPABASE_") ? BASE : undefined);

// O client service_role nasce no topo do módulo e guarda o fetch da hora: o falso entra antes do import.
const VENDA = "11111111-1111-4111-8111-111111111111";
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

let statusDaVenda = "proposal";
let gravadas = 0;
globalThis.fetch = ((entrada: RequestInfo | URL, opcoes?: RequestInit) => {
  const req = new Request(entrada, opcoes);
  const rota = new URL(req.url).pathname;
  if (rota === "/auth/v1/user") return Promise.resolve(json({ id: "u1", role: "authenticated" }));
  if (rota === "/rest/v1/sales") {
    const agora = new Date().toISOString();
    return Promise.resolve(json([{ id: VENDA, status: statusDaVenda, stage: "proposal", amount: 100, salesperson_id: "sp1", created_at: agora, updated_at: agora }]));
  }
  if (rota === "/rest/v1/salespeople") return Promise.resolve(json([{ id: "sp1", auth_user_id: "u1" }]));
  if (rota === "/rest/v1/deal_velocity_predictions" && req.method === "POST") {
    gravadas++;
    return Promise.resolve(json([], 201));
  }
  return Promise.resolve(json([]));
}) as typeof fetch;

type Handler = (req: Request) => Promise<Response>;
let handler: Handler | undefined;
const servir = Deno.serve;
Deno.serve = ((h: Handler) => {
  handler = h;
  return {};
}) as unknown as typeof Deno.serve;
await import("./index.ts");
Deno.serve = servir;

async function prever(status: string, corpo: unknown = { sale_id: VENDA }, cabecalho: Record<string, string> = { Authorization: "Bearer token" }) {
  statusDaVenda = status;
  gravadas = 0;
  const res = await handler!(
    new Request(`${BASE}/functions/v1/predict-deal-velocity`, { method: "POST", headers: cabecalho, body: JSON.stringify(corpo) }),
  );
  return { status: res.status, corpo: await res.json(), gravadas };
}
const teste = (name: string, fn: () => Promise<void>) => Deno.test({ name, fn, sanitizeOps: false, sanitizeResources: false });

teste("venda ganha, perdida ou cancelada é pulada e nada é gravado", async () => {
  for (const status of ["completed", "won", "closed", "lost", "cancelled"]) {
    const r = await prever(status);
    assertEquals([status, r.status, r.corpo, r.gravadas], [status, 200, { skipped: true, reason: "deal closed" }, 0]);
  }
});

teste("venda aberta continua recebendo previsão", async () => {
  const r = await prever("proposal");
  assertEquals([r.status, r.corpo.sale_id, r.gravadas], [200, VENDA, 1]);
});

teste("erros saem no envelope", async () => {
  const semId = await prever("proposal", {});
  assertEquals([semId.status, semId.corpo.ok, semId.corpo.error.code], [400, false, "BAD_REQUEST"]);
  const semToken = await prever("proposal", { sale_id: VENDA }, {});
  assertEquals([semToken.status, semToken.corpo.ok, semToken.corpo.error.code], [401, false, "UNAUTHORIZED"]);
});
