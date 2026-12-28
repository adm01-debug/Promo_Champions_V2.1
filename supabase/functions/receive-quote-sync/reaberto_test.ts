// Orçamento reaberto no Gifts: o aviso de situação chega a quem muda o orçamento, e não só ao espelho.
// Sobe o handler real, com o banco falso no lugar do fetch.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const BASE = "http://supabase.teste";
const SEGREDO = "segredo-de-teste";
Deno.env.set("SUPABASE_URL", BASE);
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "chave-servico-de-teste");
Deno.env.set("PROMOGIFTS_WEBHOOK_SECRET", SEGREDO);

type Handler = (req: Request) => Promise<Response>;
let handler: Handler | undefined;
const servir = Deno.serve;
Deno.serve = ((_opcoes: unknown, h?: Handler) => {
  handler = h ?? (_opcoes as Handler);
  return {};
}) as unknown as typeof Deno.serve;
await import("./index.ts");
Deno.serve = servir;

const ORC = "11111111-1111-4111-8111-111111111111";
const EM = "2026-12-27T18:00:00.123456+00:00";
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
async function assinar(corpo: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(SEGREDO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(corpo));
  return "sha256=" + [...new Uint8Array(s)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function manda(corpoAviso: Record<string, unknown>, cabecalho: Record<string, string>, rpc = () => json({ resultado: "reaberto" })) {
  const rpcs: Record<string, unknown>[] = [];
  const chaves: string[] = [];
  const outras: string[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (entrada: RequestInfo | URL, opcoes?: RequestInit) => {
    const req = new Request(entrada, opcoes);
    const rota = new URL(req.url).pathname.replace("/rest/v1/", "");
    if (rota === "rpc/orcamento_situacao_do_gifts") {
      rpcs.push(await req.json());
      return rpc();
    }
    if (rota === "webhook_inbound_dedupe" && req.method === "POST") {
      chaves.push((await req.json()).correlation_key);
      return json({ id: "r1" }, 201);
    }
    outras.push(`${req.method} ${rota}`);
    return json([], 201);
  }) as typeof fetch;
  try {
    const corpo = JSON.stringify(corpoAviso);
    const res = await handler!(
      new Request(`${BASE}/functions/v1/receive-quote-sync`, {
        method: "POST",
        headers: { "x-webhook-signature": await assinar(corpo), ...cabecalho },
        body: corpo,
      }),
    );
    return { status: res.status, corpo: await res.json(), rpcs, chaves, outras };
  } finally {
    globalThis.fetch = real;
  }
}
const teste = (name: string, fn: () => Promise<void>) => Deno.test({ name, fn, sanitizeOps: false, sanitizeResources: false });
const aviso = { quote_id: ORC, quote_number: "10999/26", status: "pending", old_status: "sent", total: 1500.5, event_at: EM };
const esperado = [{ p_external_quote_id: ORC, p_status: "pending", p_old_status: "sent", p_ocorrido_em: EM }];

teste("aviso do despachante do Gifts: X-Event e data, com chave tirada do próprio aviso", async () => {
  const r = await manda({ event: "quote.pending", timestamp: "2026-12-27T18:00:01Z", version: "1", data: aviso }, { "X-Event": "quote.pending" });
  assertEquals([r.status, r.corpo.situacao], [200, "reaberto"]);
  assertEquals(r.rpcs, esperado);
  assertEquals(r.chaves, [`gifts:${ORC}:pending:${EM}`]);
  assertEquals(r.outras.some((o) => o.endsWith(" quotes")), false, "não cai no caminho antigo, que grava orçamento direto");
});

teste("formato com payload, x-webhook-event e correlation_key continua valendo", async () => {
  const r = await manda({ event: "quote.pending", correlation_key: "k1", payload: aviso }, { "x-webhook-event": "quote.pending" });
  assertEquals([r.status, r.rpcs, r.chaves], [200, esperado, ["k1"]]);
});

teste("evento que não é de reabertura só atualiza o espelho", async () => {
  for (const evento of ["quote.sent", "quote.expired", "quote.change_requested"]) {
    const r = await manda({ event: evento, data: { ...aviso, status: "sent" } }, { "x-event": evento });
    assertEquals([r.status, r.rpcs.length, r.outras.some((o) => o.includes("quotes_inbound"))], [200, 0, true]);
  }
});

teste("falha do banco devolve 500 e libera a chave, para o Gifts tentar de novo", async () => {
  const r = await manda({ event: "quote.draft", data: { ...aviso, status: "draft", old_status: "expired" } }, { "x-event": "quote.draft" }, () => json({ message: "x" }, 500));
  assertEquals([r.status, r.outras.includes("DELETE webhook_inbound_dedupe")], [500, true]);
});

teste("aviso sem hora da mudança é recusado: não há como saber se é repetido", async () => {
  const { event_at: _, ...semHora } = aviso;
  const r = await manda({ event: "quote.pending", data: semHora }, { "x-event": "quote.pending" });
  assertEquals([r.status, r.rpcs.length, r.chaves.length], [400, 0, 0]);
});
