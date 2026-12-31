// A rotina diaria chama a function sem dizer o provedor (public.post_internal_edge_job so manda scheduled_at).
// Ate 28/12/2026 isso devolvia 400 todo dia. Sobe o handler real com um Supabase falso no lugar do fetch.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { provedoresConfigurados } from "./vinculo.ts";

const BASE = "http://supabase.teste";
const SEGREDO = "segredo-cron-de-teste";
Deno.env.set("SUPABASE_URL", BASE);
Deno.env.set("SUPABASE_ANON_KEY", "chave-anon-de-teste");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "chave-servico-de-teste");

type Handler = (req: Request) => Promise<Response>;
let handler: Handler | undefined;
const original = Deno.serve;
Deno.serve = ((h: Handler) => {
  handler = h;
  return {};
}) as unknown as typeof Deno.serve;
await import("./index.ts");
Deno.serve = original;

async function chamar(
  headers: Record<string, string>,
  freshdesk?: () => Response,
  pedido: Record<string, unknown> = { scheduled_at: "2026-12-28T06:35:00Z" },
) {
  const fetchReal = globalThis.fetch;
  globalThis.fetch = ((alvo: Request | URL | string) => {
    const url = String(alvo instanceof Request ? alvo.url : alvo);
    if (url.includes("_internal_secrets")) {
      return Promise.resolve(Response.json({ key: "coaching_cron_secret", value: SEGREDO }));
    }
    if (freshdesk && new URL(url).hostname === "teste.freshdesk.com") return Promise.resolve(freshdesk());
    if (url.includes("/auth/v1/user")) return Promise.resolve(Response.json({ message: "invalid JWT" }, { status: 401 }));
    return Promise.resolve(Response.json([]));
  }) as typeof fetch;
  try {
    const r = await handler!(
      new Request(`${BASE}/functions/v1/helpdesk-sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(pedido),
      }),
    );
    return { status: r.status, corpo: await r.json() };
  } finally {
    globalThis.fetch = fetchReal;
  }
}

const CRON = { Authorization: "Bearer chave-anon-de-teste", "X-Cron-Secret": SEGREDO };
// supabase-js abre o timer de refresh fora do navegador.
const opcoes = { sanitizeOps: false, sanitizeResources: false };
const semCredencial = () =>
  ["ZENDESK_DOMAIN", "ZENDESK_EMAIL", "ZENDESK_API_TOKEN", "INTERCOM_ACCESS_TOKEN", "FRESHDESK_DOMAIN", "FRESHDESK_API_KEY"]
    .forEach((nome) => Deno.env.delete(nome));

Deno.test("so conta como configurado o provedor com todas as credenciais", () => {
  const ler = (dados: Record<string, string>) => (nome: string) => dados[nome];
  assertEquals(provedoresConfigurados(ler({})), []);
  assertEquals(provedoresConfigurados(ler({ ZENDESK_DOMAIN: "x", ZENDESK_EMAIL: "y" })), []);
  assertEquals(provedoresConfigurados(ler({ INTERCOM_ACCESS_TOKEN: "x", FRESHDESK_DOMAIN: "y", FRESHDESK_API_KEY: "z" })), ["intercom", "freshdesk"]);
});

Deno.test({ ...opcoes, name: "rotina sem nenhum provedor configurado termina bem, sem fazer nada", fn: async () => {
  semCredencial();
  assertEquals(await chamar(CRON), { status: 200, corpo: { ok: true, configurados: [], resultados: [] } });
} });

Deno.test({ ...opcoes, name: "rotina sincroniza o que esta configurado, e a falha aparece", fn: async () => {
  semCredencial();
  Deno.env.set("FRESHDESK_DOMAIN", "teste");
  Deno.env.set("FRESHDESK_API_KEY", "teste");
  const bom = await chamar(CRON, () => Response.json([]));
  assertEquals([bom.status, bom.corpo.configurados, bom.corpo.resultados[0].status], [200, ["freshdesk"], 200]);
  const ruim = await chamar(CRON, () => new Response("fora do ar", { status: 500 }));
  assertEquals([ruim.status, ruim.corpo.ok, ruim.corpo.error.code], [502, false, "UPSTREAM_ERROR"]);
  assertEquals(ruim.corpo.error.details.resultados[0].status, 500);
  semCredencial();
} });

Deno.test({ ...opcoes, name: "quem nao e a rotina continua sem entrar", fn: async () => {
  assertEquals((await chamar({ Authorization: "Bearer chave-anon-de-teste" })).status, 401);
} });

Deno.test({ ...opcoes, name: "provedor desconhecido e recusado em vez de responder ok sem ticket nenhum", fn: async () => {
  semCredencial();
  const { status, corpo } = await chamar(CRON, undefined, { provider: "zendesc" });
  assertEquals([status, corpo.ok, corpo.error.code, corpo.error.fields[0].field], [422, false, "VALIDATION_ERROR", "provider"]);
} });
