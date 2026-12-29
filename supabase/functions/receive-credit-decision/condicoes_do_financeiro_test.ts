// O Financeiro define sinal e modo fiscal no pedido, e pode mudar o modo fiscal depois. Sobe o handler
// real, com o banco falso no lugar do fetch: confere o que chega ao banco e o que o Financeiro recebe.
import { assertEquals, assertMatch } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { hmacSha256Hex } from "./contract.ts";

const BASE = "http://supabase.teste";
const SEGREDO = "segredo-de-teste";
Deno.env.set("SUPABASE_URL", BASE);
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "chave-servico-de-teste");
Deno.env.set("FINANCE_CREDITO_WEBHOOK_SECRET", SEGREDO);

type Handler = (req: Request) => Promise<Response>;
let handler: Handler | undefined;
const servir = Deno.serve;
Deno.serve = ((h: Handler) => {
  handler = h;
  return {};
}) as unknown as typeof Deno.serve;
await import("./index.ts");
Deno.serve = servir;

const PEDIDO = "0d1f8d3c-0000-4000-8000-000000000001";
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

async function manda(event: string, payload: Record<string, unknown>, banco: (rpc: string) => Response) {
  const rpcs: { nome: string; corpo: Record<string, unknown> }[] = [];
  const reservas: string[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (entrada: RequestInfo | URL, opcoes?: RequestInit) => {
    const req = new Request(entrada, opcoes);
    const rota = new URL(req.url).pathname.replace("/rest/v1/", "");
    if (rota.startsWith("rpc/")) {
      rpcs.push({ nome: rota.slice(4), corpo: await req.json() });
      return banco(rota.slice(4));
    }
    if (rota === "webhook_inbound_dedupe") reservas.push(req.method);
    return json({ id: "r1" }, 201);
  }) as typeof fetch;
  try {
    const corpo = JSON.stringify({ event, correlation_key: "a1:modo_fiscal:2", payload });
    const res = await handler!(
      new Request(`${BASE}/functions/v1/receive-credit-decision`, {
        method: "POST",
        headers: { "x-webhook-signature": `sha256=${await hmacSha256Hex(SEGREDO, corpo)}` },
        body: corpo,
      }),
    );
    return { status: res.status, corpo: await res.json(), rpcs, reservas };
  } finally {
    globalThis.fetch = real;
  }
}
const teste = (name: string, fn: () => Promise<void>) =>
  Deno.test({ name, fn, sanitizeOps: false, sanitizeResources: false });
const mudanca = { pedido_id: PEDIDO, analise_id: "a1", modo_fiscal: "venda_na_saida", modo_fiscal_versao: 2, motivo: "nota única" };

teste("a decisão leva sinal, modo fiscal e motivo da recusa ao banco", async () => {
  const r = await manda("credito.decidido", {
    pedido_id: PEDIDO, analise_id: "a1", decisao: "aprovado", limite_aprovado: 5000, parcelas_max: 3,
    sinal_percentual: 50, sinal_valor: 500.5, modo_fiscal: "remessa_e_venda_apos_entrega", modo_fiscal_versao: 1,
  }, () => json({ status: "aplicado", credit_status: "aprovado", itens_supply: 1 }));
  assertEquals(r.status, 200);
  assertEquals(r.rpcs.filter((x) => x.nome === "aplicar_decisao_credito").map((x) => x.corpo), [{
    p_order_id: PEDIDO, p_decisao: "aprovado", p_limite: 5000, p_parcelas: 3, p_parecer: null,
    p_sinal_percentual: 50, p_sinal_valor: 500.5, p_modo_fiscal: "remessa_e_venda_apos_entrega",
    p_modo_fiscal_versao: 1, p_motivo_recusa: null,
  }]);
});

teste("o formato antigo da decisão continua aceito", async () => {
  const r = await manda("credito.decidido", { pedido_id: PEDIDO, analise_id: "a1", decisao: "reprovado" },
    () => json({ status: "aplicado", credit_status: "reprovado" }));
  assertEquals(r.status, 200);
  assertEquals(r.rpcs.find((x) => x.nome === "aplicar_decisao_credito")?.corpo.p_modo_fiscal, null);
});

teste("modo fiscal desconhecido não para a decisão, e o Financeiro fica sabendo", async () => {
  const r = await manda("credito.decidido", {
    pedido_id: PEDIDO, analise_id: "a1", decisao: "aprovado", sinal_percentual: 30, modo_fiscal: "modo_de_2027", motivo_recusa: "x",
  }, () => json({ status: "aplicado", credit_status: "aprovado", modo_fiscal_a_conferir: true }));
  const corpo = r.rpcs.find((x) => x.nome === "aplicar_decisao_credito")?.corpo;
  assertEquals([r.status, corpo?.p_modo_fiscal, corpo?.p_motivo_recusa], [200, "modo_de_2027", null]);
  assertEquals((r.corpo.data ?? r.corpo).modo_fiscal_a_conferir, true);
});

teste("a mudança do modo fiscal chega ao banco com versão e motivo, sem reservar a chave", async () => {
  const r = await manda("pedido.modo_fiscal_alterado", mudanca,
    () => json({ status: "aplicado", modo_fiscal: "venda_na_saida", modo_fiscal_versao: 2 }));
  assertEquals([r.status, r.corpo.data?.status ?? r.corpo.status], [200, "aplicado"]);
  assertEquals(r.rpcs.filter((x) => x.nome === "aplicar_modo_fiscal").map((x) => x.corpo), [
    { p_order_id: PEDIDO, p_modo_fiscal: "venda_na_saida", p_versao: 2, p_motivo: "nota única" },
  ]);
  assertEquals(r.reservas, []);
});

teste("recusa volta como 409 com o motivo, e repetida volta igual", async () => {
  for (let i = 0; i < 2; i++) {
    const r = await manda("pedido.modo_fiscal_alterado", mudanca,
      () => json({ status: "recusado", motivo: "A nota fiscal deste pedido ja foi emitida.", modo_fiscal: "venda_na_saida", modo_fiscal_versao: 1 }));
    assertEquals(r.status, 409);
    assertMatch(JSON.stringify(r.corpo), /nota fiscal deste pedido ja foi emitida/);
  }
});

teste("versão já aplicada é sucesso; pedido desconhecido é 404; falha do banco é 500", async () => {
  const st = async (x: Response) => (await manda("pedido.modo_fiscal_alterado", mudanca, () => x)).status;
  assertEquals(await st(json({ status: "versao_ja_aplicada", modo_fiscal_versao: 2 })), 200);
  assertEquals(await st(json({ status: "pedido_nao_encontrado" })), 404);
  assertEquals(await st(json({ message: "x" }, 500)), 500);
});

teste("modo desconhecido, versão zero, motivo vazio e evento estranho não chegam ao banco", async () => {
  for (const [evento, corpo, status] of [
    ["pedido.modo_fiscal_alterado", { ...mudanca, modo_fiscal: "outro_modo" }, 422],
    ["pedido.modo_fiscal_alterado", { ...mudanca, modo_fiscal_versao: 0 }, 422],
    ["pedido.modo_fiscal_alterado", { ...mudanca, motivo: "  " }, 422],
    ["credito.decidido", { pedido_id: PEDIDO, analise_id: "a1", decisao: "aprovado", sinal_percentual: 101 }, 422],
    ["pedido.outra_coisa", mudanca, 400],
  ] as const) {
    const r = await manda(evento, corpo, () => json({ status: "aplicado" }));
    assertEquals([r.status, r.rpcs.filter((x) => x.nome.startsWith("aplicar")).length], [status, 0]);
  }
});
