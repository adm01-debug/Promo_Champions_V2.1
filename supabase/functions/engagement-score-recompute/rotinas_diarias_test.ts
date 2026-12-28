// Rotinas diárias de engajamento chamadas pelo pg_cron.
//
// O agendador manda Bearer anon + X-Cron-Secret e corpo { scheduled_at }
// (public.post_internal_edge_job): não há usuário para conferir papel. Sobe o
// handler real de cada function com um Supabase falso no lugar do fetch.

const BASE = "http://supabase.teste";
const ANON = "chave-anon-de-teste";
const SEGREDO = "segredo-cron-de-teste";

Deno.env.set("SUPABASE_URL", BASE);
Deno.env.set("SUPABASE_ANON_KEY", ANON);
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "chave-servico-de-teste");

type Handler = (req: Request) => Promise<Response>;
type Linha = Record<string, unknown>;
interface Chamada {
  metodo: string;
  caminho: string;
  corpo: string;
}

let chamadas: Chamada[] = [];
let tabelas: Record<string, Linha[]> = {};
let recusaEscrita = false;

function igual(atual: unknown, esperado: unknown, mensagem: string) {
  const [a, e] = [JSON.stringify(atual), JSON.stringify(esperado)];
  if (a !== e) throw new Error(`${mensagem}: esperado ${e}, veio ${a}`);
}

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

async function supabaseFalso(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init);
  const url = new URL(req.url);
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  chamadas.push({ metodo: req.method, caminho: url.pathname, corpo: await req.text() });
  if (url.pathname === "/auth/v1/user") {
    return token.startsWith("jwt-")
      ? json({ id: token, role: "authenticated", aud: "authenticated" })
      : json({ message: "invalid JWT" }, 401);
  }
  if (url.pathname === "/rest/v1/rpc/is_admin_or_manager") return json(token === "jwt-gestor");
  if (url.pathname === "/rest/v1/rpc/bulk_recompute_engagement") return json(7);
  if (url.pathname.startsWith("/rest/v1/rpc/")) return json([]);
  if (req.method !== "GET") {
    return recusaEscrita ? json({ code: "23514", message: "violates check constraint" }, 400) : json([], 201);
  }
  const linhas = tabelas[url.pathname.replace("/rest/v1/", "")] ?? [];
  return req.headers.get("Accept")?.includes("vnd.pgrst.object") ? json(linhas[0] ?? null) : json(linhas);
}

async function carregar(importar: () => Promise<unknown>): Promise<Handler> {
  let handler: Handler | undefined;
  const original = Deno.serve;
  Deno.serve = ((h: Handler) => {
    handler = h;
    return {};
  }) as unknown as typeof Deno.serve;
  try {
    await importar();
  } finally {
    Deno.serve = original;
  }
  if (!handler) throw new Error("a function não registrou handler em Deno.serve");
  return handler;
}

const funcoes = {
  "engagement-score-recompute": await carregar(() => import("./index.ts")),
  "email-engagement-scorer": await carregar(() => import("../email-engagement-scorer/index.ts")),
  "send-time-optimizer": await carregar(() => import("../send-time-optimizer/index.ts")),
  "expansion-detector": await carregar(() => import("../expansion-detector/index.ts")),
};
type Funcao = keyof typeof funcoes;
const NOMES = Object.keys(funcoes) as Funcao[];

const CRON = { apikey: ANON, Authorization: `Bearer ${ANON}`, "X-Cron-Secret": SEGREDO };
const AGORA = new Date().toISOString();
const DADOS = {
  email_tracking_events: ["sent", "opened", "opened", "opened"].map((event_type) => ({
    sale_id: "venda-1",
    event_type,
    tracked_at: AGORA,
  })),
  expansion_playbooks: [],
};

async function chamar(funcao: Funcao, headers: Record<string, string>, dados: Record<string, Linha[]> = DADOS) {
  chamadas = [];
  tabelas = { _internal_secrets: [{ value: SEGREDO }], ...dados };
  const fetchReal = globalThis.fetch;
  globalThis.fetch = supabaseFalso;
  try {
    const res = await funcoes[funcao](
      new Request(`${BASE}/functions/v1/${funcao}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ scheduled_at: AGORA }),
      }),
    );
    return { status: res.status, corpo: await res.json() };
  } finally {
    globalThis.fetch = fetchReal;
  }
}

const gravou = (tabela: string) =>
  chamadas.filter((c) => c.metodo === "POST" && c.caminho === `/rest/v1/${tabela}`)
    .flatMap((c) => [JSON.parse(c.corpo)].flat() as Linha[]);
// Papel e situação da conta são consultas, mesmo indo por POST.
const CONSULTAS = ["/rest/v1/rpc/is_admin_or_manager", "/rest/v1/rpc/conta_conferir"];
const escritas = () => chamadas.filter((c) => c.metodo !== "GET" && !CONSULTAS.includes(c.caminho)).length;

// supabase-js abre o timer de refresh fora do navegador.
const opcoes = { sanitizeOps: false, sanitizeResources: false };

for (const funcao of NOMES) {
  Deno.test({
    ...opcoes,
    name: `${funcao}: a rotina agendada roda sem usuário`,
    fn: async () => {
      const r = await chamar(funcao, CRON);
      igual(r.status, 200, JSON.stringify(r.corpo));
      igual(chamadas.some((c) => c.caminho.endsWith("/is_admin_or_manager")), false, "não há papel a conferir");
    },
  });
  Deno.test({
    ...opcoes,
    name: `${funcao}: segredo errado, sem login e papel comum não gravam nada`,
    fn: async () => {
      igual((await chamar(funcao, { ...CRON, "X-Cron-Secret": "errado" })).status, 401, "segredo errado");
      igual(escritas(), 0, "segredo errado não grava");
      igual((await chamar(funcao, {})).status, 401, "sem login");
      igual((await chamar(funcao, { Authorization: "Bearer jwt-comum" })).status, 403, "papel comum");
      igual(escritas(), 0, "papel comum não grava");
    },
  });
}

Deno.test({
  ...opcoes,
  name: "rotina recalcula quem teve e-mail no período",
  fn: async () => {
    igual((await chamar("engagement-score-recompute", CRON)).corpo.updated, 7, "total do banco");
    await chamar("email-engagement-scorer", CRON);
    igual(gravou("email_engagement_scores").map((l) => l.sale_id), ["venda-1"], "nota de engajamento");
    await chamar("send-time-optimizer", CRON);
    igual(gravou("send_time_profiles").map((l) => [l.sale_id, l.sample_size !== 0]), [["venda-1", true]], "horário");
    igual((await chamar("send-time-optimizer", CRON, {})).corpo, { updated: 0, fallbacks: 0, total: 0 }, "sem e-mail");
    igual(escritas() - 1, 0, "sem e-mail só consulta a média geral");
  },
});

Deno.test({
  ...opcoes,
  name: "falha ao gravar responde erro, não sucesso",
  fn: async () => {
    recusaEscrita = true;
    try {
      for (const funcao of ["email-engagement-scorer", "send-time-optimizer"] as const) {
        igual((await chamar(funcao, CRON)).status, 500, funcao);
      }
    } finally {
      recusaEscrita = false;
    }
  },
});

Deno.test("nenhuma function confere papel de usuário em chamada do agendador", async () => {
  const raiz = new URL("../", import.meta.url);
  const erradas: string[] = [];
  for await (const pasta of Deno.readDir(raiz)) {
    if (!pasta.isDirectory) continue;
    const fonte = await Deno.readTextFile(new URL(`${pasta.name}/index.ts`, raiz)).catch(() => "");
    if (/=\s*await caller!\./.test(fonte)) erradas.push(pasta.name);
  }
  igual(erradas, [], "usar cronCall ? ... : await caller!.client");
});
