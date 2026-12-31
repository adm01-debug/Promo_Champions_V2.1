// Taxa de ganho conta só negócio decidido: aberto não é perda. Sobe o handler real,
// com o banco falso no lugar do fetch.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const BASE = "http://supabase.teste";
// Ambiente simulado: os clients só precisam de um valor não vazio.
Deno.env.get = (nome: string) => (nome.startsWith("SUPABASE_") ? BASE : undefined);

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

let n = 0;
const vendas = (quantas: number, product_name: string, amount: number, status: string) =>
  Array.from({ length: quantas }, () => ({
    id: `v${++n}`,
    amount,
    category: "brinde",
    product_name,
    salesperson_id: null,
    status,
    created_at: new Date().toISOString(),
    lost_to_competitor_id: null,
  }));

// Caneca: 12 decididas (7 ganhas, 5 perdidas) e 12 abertas.
// Squeeze: mais linhas no total, mas só 2 decididas.
const linhas = [
  ...vendas(4, "Caneca", 200, "won"),
  ...vendas(2, "Caneca", 200, "closed"),
  ...vendas(2, "Caneca", 200, "cancelled"),
  ...vendas(2, "Caneca", 200, "proposal"),
  ...vendas(1, "Caneca", 100, "completed"),
  ...vendas(3, "Caneca", 100, "lost"),
  ...vendas(10, "Caneca", 100, "lead"),
  ...vendas(2, "Squeeze", 50, "won"),
  ...vendas(30, "Squeeze", 50, "negotiation"),
];

async function chamar(gestor: boolean, cabecalho: Record<string, string> = { Authorization: "Bearer token" }) {
  const real = globalThis.fetch;
  globalThis.fetch = ((entrada: RequestInfo | URL, opcoes?: RequestInit) => {
    const rota = new URL(new Request(entrada, opcoes).url).pathname;
    if (rota === "/auth/v1/user") return Promise.resolve(json({ id: "u1", role: "authenticated" }));
    if (rota === "/rest/v1/rpc/is_admin_or_manager") return Promise.resolve(json(gestor));
    if (rota === "/rest/v1/sales") return Promise.resolve(json(linhas));
    return Promise.resolve(json([]));
  }) as typeof fetch;
  try {
    const res = await handler!(new Request(`${BASE}/functions/v1/pricing-intelligence?days=30`, { headers: cabecalho }));
    return { status: res.status, corpo: await res.json() };
  } finally {
    globalThis.fetch = real;
  }
}
const teste = (name: string, fn: () => Promise<void>) => Deno.test({ name, fn, sanitizeOps: false, sanitizeResources: false });

teste("taxa por produto ignora negócio aberto", async () => {
  const { corpo } = await chamar(true);
  const caneca = corpo.product_recommendations.find((p: { product_name: string }) => p.product_name === "Caneca");
  assertEquals([caneca.win_rate, caneca.recommended_price], [7 / 12, 150]);
});

teste("faixas de desconto e taxa base usam só os decididos", async () => {
  const { corpo } = await chamar(true);
  // Sem desconto: 6 ganhas em 8 decididas. 50% de desconto: 1 em 4. Squeeze (sem desconto): 2 em 2.
  assertEquals(corpo.optimizer.base_win_rate, 8 / 10);
  assertEquals(Math.round(corpo.optimizer.discount_elasticity * 1000) / 1000, Math.round(((0.25 - 0.8) / 0.3) * 1000) / 1000);
});

teste("curva de preço é do produto com mais decididos e conta só eles", async () => {
  const { corpo } = await chamar(true);
  assertEquals(corpo.elasticity.product_name, "Caneca");
  const pontos = corpo.elasticity.points as { price: number; win_rate: number; volume: number }[];
  assertEquals(pontos.reduce((s, p) => s + p.volume, 0), 12);
  assertEquals(pontos.reduce((s, p) => s + (p.volume * p.win_rate) / 100, 0), 7);
});

teste("recusa sai no envelope de erro", async () => {
  const semPapel = await chamar(false);
  assertEquals([semPapel.status, semPapel.corpo.ok, semPapel.corpo.error.code], [403, false, "FORBIDDEN"]);
  const semToken = await chamar(true, {});
  assertEquals([semToken.status, semToken.corpo.ok, semToken.corpo.error.code], [401, false, "UNAUTHORIZED"]);
});
