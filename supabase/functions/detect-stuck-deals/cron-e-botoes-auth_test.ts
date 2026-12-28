// Rotinas do pg_cron e botões de admin que respondiam 401 sempre.
//
// Sobe o handler real de cada function (Deno.serve interceptado) com um
// Supabase falso no lugar do fetch: sem rede, sem secrets.
//
// O pg_cron chama com Bearer anon + X-Cron-Secret e corpo { scheduled_at }
// (public.post_internal_edge_job). O botão do painel chama só com o JWT.

const BASE = "http://supabase.teste";
const ANON = "chave-anon-de-teste";
const SERVICO = "chave-servico-de-teste";
const SEGREDO = "segredo-cron-de-teste";

Deno.env.set("SUPABASE_URL", BASE);
Deno.env.set("SUPABASE_ANON_KEY", ANON);
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", SERVICO);
for (const nome of ["V4_CALLBACK_URL", "V4_CALLBACK_API_KEY", "CRM_CALLBACK_API_KEY", "SLACK_WEBHOOK_URL"]) {
  Deno.env.delete(nome);
}

type Handler = (req: Request) => Promise<Response>;
type Linha = Record<string, unknown>;

interface Chamada {
  metodo: string;
  caminho: string;
  token: string;
  corpo: string;
}

let chamadas: Chamada[] = [];
let tabelas: Record<string, Linha[]> = {};

function assert(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(mensagem);
}

function igual(atual: unknown, esperado: unknown, mensagem: string) {
  assert(
    JSON.stringify(atual) === JSON.stringify(esperado),
    `${mensagem}: esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(atual)}`,
  );
}

function json(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Colunas reais de public.salespeople: pedir outra devolve 42703, como o PostgREST.
const COLUNAS_SALESPEOPLE = [
  "auth_user_id", "avatar_url", "commission_rate", "created_at", "email", "id", "is_active", "name",
  "notify_sales_email", "notify_sales_in_app", "role", "score_total", "squad_id", "updated_at",
];

function filtrar(linhas: Linha[], url: URL): Linha[] {
  let resultado = linhas;
  for (const [coluna, filtro] of url.searchParams) {
    if (filtro.startsWith("eq.")) {
      resultado = resultado.filter((l) => !(coluna in l) || String(l[coluna]) === filtro.slice(3));
    } else if (filtro.startsWith("in.(")) {
      const valores = filtro.slice(4, -1).split(",").map((v) => v.replaceAll('"', ""));
      resultado = resultado.filter((l) => !(coluna in l) || valores.includes(String(l[coluna])));
    } else if (filtro === "is.null") {
      resultado = resultado.filter((l) => l[coluna] === null);
    } else if (filtro.startsWith("lt.")) {
      resultado = resultado.filter((l) => String(l[coluna]) < filtro.slice(3));
    }
  }
  return resultado;
}

// Guarda o estado dos scores com o UNIQUE(owner_id, source) comum do banco:
// owner_id nulo nunca conflita. Só admin/gestor e service_role escrevem (RLS).
function gravarScores(metodo: string, url: URL, token: string, corpo: string): Response {
  if (token === "jwt-comum") return json({ code: "42501", message: "row-level security" }, 403);
  const scores = (tabelas.forecast_confidence_scores ??= []);
  // Toda linha do PostgREST tem `id`: o handler lê o id para atualizar a mais
  // recente da origem (owner_id nulo não conflita no UNIQUE) em vez de inserir.
  let proximo = scores.length;
  for (const l of scores) if (l.id === undefined) l.id = `id-${proximo++}`;
  if (metodo === "DELETE") {
    const apagadas = new Set(filtrar(scores, url));
    scores.splice(0, scores.length, ...scores.filter((l) => !apagadas.has(l)));
    return json([]);
  }
  const enviado = JSON.parse(corpo) as Linha | Linha[];
  const linhas = Array.isArray(enviado) ? enviado : [enviado];
  // PATCH/PUT com filtro = update das linhas que casam com o filtro (não insere).
  if (metodo === "PATCH" || metodo === "PUT") {
    for (const alvo of filtrar(scores, url)) Object.assign(alvo, linhas[0], { id: alvo.id });
    return json([], 200);
  }
  if (url.searchParams.has("on_conflict")) {
    const chaves = url.searchParams.get("on_conflict")!.split(",");
    // UNIQUE(owner_id, source) do banco: nulo nunca conflita.
    const casa = (l: Linha, nova: Linha) =>
      chaves.every((c) => nova[c] !== null && nova[c] !== undefined && l[c] === nova[c]);
    for (const nova of linhas) {
      const alvo = scores.find(casa.bind(null, nova));
      if (alvo) Object.assign(alvo, nova, { id: alvo.id });
      else scores.push({ ...nova, id: `id-${proximo++}` });
    }
    return json([], 201);
  }
  for (const nova of linhas) {
    const i = scores.findIndex((l) =>
      nova.owner_id !== null && l.owner_id === nova.owner_id && l.source === nova.source
    );
    if (i < 0) scores.push({ ...nova, id: `id-${proximo++}` });
    else scores[i] = { ...nova, id: scores[i].id };
  }
  return json([], 201);
}

async function supabaseFalso(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init);
  const url = new URL(req.url);
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const corpo = await req.text();
  chamadas.push({ metodo: req.method, caminho: url.pathname, token, corpo });

  if (url.pathname === "/auth/v1/user") {
    if (token !== "jwt-gestor" && token !== "jwt-comum") return json({ message: "invalid JWT" }, 401);
    return json({ id: token, role: "authenticated", aud: "authenticated" });
  }
  if (url.pathname === "/rest/v1/rpc/is_admin_or_manager") return json(token === "jwt-gestor");
  if (url.pathname.startsWith("/rest/v1/rpc/")) return json(null);

  const tabela = url.pathname.replace("/rest/v1/", "");
  if (req.method !== "GET" && tabela === "forecast_confidence_scores") {
    return gravarScores(req.method, url, token, corpo);
  }
  if (req.method !== "GET") return json([], 201);
  if (tabela === "salespeople") {
    const inexistente = (url.searchParams.get("select") ?? "").split(",")
      .find((c) => c !== "*" && !COLUNAS_SALESPEOPLE.includes(c.trim()));
    if (inexistente) {
      return json({ code: "42703", message: `column salespeople.${inexistente} does not exist` }, 400);
    }
  }
  const linhas = filtrar(tabelas[tabela] ?? [], url);
  if (req.headers.get("Accept")?.includes("vnd.pgrst.object")) {
    return linhas[0] ? json(linhas[0]) : json({ code: "PGRST116", message: "0 rows" }, 406);
  }
  return json(linhas);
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
  assert(handler, "a function não registrou handler em Deno.serve");
  return handler;
}

const funcoes = {
  "detect-stuck-deals": await carregar(() => import("../detect-stuck-deals/index.ts")),
  "calculate-committee-coverage": await carregar(() => import("../calculate-committee-coverage/index.ts")),
  "compute-forecast-accuracy": await carregar(() => import("../compute-forecast-accuracy/index.ts")),
  "notify-v4-quote-status": await carregar(() => import("../notify-v4-quote-status/index.ts")),
  "edge-retry-threshold-alert": await carregar(() => import("../edge-retry-threshold-alert/index.ts")),
};
type Funcao = keyof typeof funcoes;

const CRON = { Authorization: `Bearer ${ANON}`, "X-Cron-Secret": SEGREDO };
const usuario = (jwt: string) => ({ Authorization: `Bearer ${jwt}` });

async function chamar(
  funcao: Funcao,
  headers: Record<string, string>,
  corpo: unknown = {},
  dados: Record<string, Linha[]> = {},
) {
  chamadas = [];
  tabelas = { _internal_secrets: [{ key: "coaching_cron_secret", value: SEGREDO }], ...dados };
  const fetchReal = globalThis.fetch;
  globalThis.fetch = supabaseFalso;
  try {
    const res = await funcoes[funcao](
      new Request(`${BASE}/functions/v1/${funcao}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(corpo),
      }),
    );
    return { status: res.status, corpo: await res.json() };
  } finally {
    globalThis.fetch = fetchReal;
  }
}

const escritas = () =>
  chamadas.filter((c) => c.metodo !== "GET" && c.caminho.startsWith("/rest/v1/") && !c.caminho.includes("/rpc/"));

// supabase-js abre o timer de refresh fora do navegador.
const opcoes = { sanitizeOps: false, sanitizeResources: false };

for (const funcao of Object.keys(funcoes) as Funcao[]) {
  Deno.test({
    ...opcoes,
    name: `${funcao}: sem autenticação válida continua 401 e não escreve nada`,
    fn: async () => {
      const semNada: Record<string, string> = {};
      for (
        const headers of [
          semNada,
          usuario(ANON),
          { ...usuario(ANON), "X-Cron-Secret": "segredo-errado" },
          usuario("jwt-forjado"),
        ]
      ) {
        const res = await chamar(funcao, headers);
        igual(res.status, 401, `headers ${JSON.stringify(headers)}`);
        igual(res.corpo.error.code, "UNAUTHORIZED", "envelope de erro");
        igual(escritas(), [], "401 não pode escrever");
      }
    },
  });

  Deno.test({
    ...opcoes,
    name: `${funcao}: pg_cron (anon + X-Cron-Secret) e service_role passam`,
    fn: async () => {
      for (const headers of [CRON, usuario(SERVICO)]) {
        const res = await chamar(funcao, headers, { scheduled_at: "2026-12-26T07:00:00Z" });
        igual(res.status, 200, `headers ${Object.keys(headers)} → ${JSON.stringify(res.corpo)}`);
        const dados = chamadas.filter((c) => c.caminho.startsWith("/rest/v1/"));
        assert(dados.length > 0, "a rotina precisa consultar o banco");
        assert(dados.every((c) => c.token === SERVICO), "job interno consulta com service_role");
      }
    },
  });
}

for (const funcao of ["detect-stuck-deals", "notify-v4-quote-status", "edge-retry-threshold-alert"] as const) {
  Deno.test({
    ...opcoes,
    name: `${funcao}: usuário comum 403, admin/gestor 200`,
    fn: async () => {
      const comum = await chamar(funcao, usuario("jwt-comum"));
      igual(comum.status, 403, "usuário comum");
      igual(comum.corpo.error.code, "FORBIDDEN", "envelope de erro");
      igual(escritas(), [], "403 não pode escrever");

      igual((await chamar(funcao, usuario("jwt-gestor"))).status, 200, "admin/gestor");
    },
  });
}

const COMITE = {
  deal_stakeholders: [
    { id: "s1", sale_id: "aberta", dmu_role: "decision_maker", influence_level: "high", sentiment: "positive" },
    { id: "s2", sale_id: "ganha", dmu_role: "champion", influence_level: "high", sentiment: "positive" },
  ],
  deal_committee_coverage: [{ id: "c1", sale_id: "sem-contato" }],
  sales: [
    { id: "aberta", salesperson_id: "v1", status: "proposal" },
    { id: "ganha", salesperson_id: "v1", status: "won" },
    { id: "sem-contato", salesperson_id: "v1", status: "lead" },
  ],
  salespeople: [{ id: "v1", auth_user_id: "u1" }],
};

Deno.test({
  ...opcoes,
  name: "calculate-committee-coverage: o cron recalcula em lote só os negócios abertos já avaliados",
  fn: async () => {
    const res = await chamar("calculate-committee-coverage", CRON, { scheduled_at: "x" }, COMITE);
    igual(res.corpo, { success: true, processed: 2, skipped: 0 }, "resumo do lote");

    const [upsert, ...resto] = escritas();
    igual(resto, [], "um único upsert");
    const linhas = (JSON.parse(upsert.corpo) as Linha[]).map((l) => ({
      sale_id: l.sale_id,
      owner_id: l.owner_id,
      coverage_score: l.coverage_score,
      tier: l.tier,
      stakeholder_count: l.stakeholder_count,
    }));
    igual(linhas, [
      { sale_id: "aberta", owner_id: "u1", coverage_score: 45, tier: "partial", stakeholder_count: 1 },
      { sale_id: "sem-contato", owner_id: "u1", coverage_score: 15, tier: "weak", stakeholder_count: 0 },
    ], "venda ganha fica de fora");
  },
});

Deno.test({
  ...opcoes,
  name: "calculate-committee-coverage: usuário não dispara o lote nem calcula venda que a RLS esconde",
  fn: async () => {
    const semVenda = await chamar("calculate-committee-coverage", usuario("jwt-gestor"), {}, COMITE);
    igual(semVenda.status, 400, "lote é só do job interno");
    igual(escritas(), [], "sem escrita");

    const alheia = await chamar("calculate-committee-coverage", usuario("jwt-comum"), { sale_id: "de-outro" });
    igual(alheia.status, 404, "venda invisível para o usuário");
    igual(escritas(), [], "sem escrita");
  },
});

Deno.test({
  ...opcoes,
  name: "calculate-committee-coverage: o cálculo de um negócio grava o dono pelo auth_user_id",
  fn: async () => {
    const res = await chamar("calculate-committee-coverage", usuario("jwt-gestor"), { sale_id: "aberta" }, COMITE);
    igual(res.status, 200, JSON.stringify(res.corpo));
    const [upsert] = escritas();
    assert(upsert, "a cobertura precisa ser gravada");
    igual((JSON.parse(upsert.corpo) as Linha).owner_id, "u1", "dono");
  },
});

Deno.test({
  ...opcoes,
  name: "compute-forecast-accuracy: usuário continua consultando sob a própria RLS",
  fn: async () => {
    const res = await chamar("compute-forecast-accuracy", usuario("jwt-comum"));
    igual(res.status, 200, "comportamento do botão Calcular preservado");
    const dados = chamadas.filter((c) => c.caminho.startsWith("/rest/v1/") && c.caminho !== "/rest/v1/_internal_secrets");
    assert(dados.length > 0 && dados.every((c) => c.token === "jwt-comum"), "nunca service_role para usuário");
  },
});

Deno.test({
  ...opcoes,
  name: "compute-forecast-accuracy: apuração 1:1 (objeto) gera o score de confiança",
  fn: async () => {
    const res = await chamar("compute-forecast-accuracy", CRON, {}, {
      forecast_snapshots: [{
        id: "f1",
        owner_id: "v1",
        source: "weighted",
        period_start: "2026-01-01",
        period_end: "2026-01-31",
        weighted_amount: 100,
        forecast_accuracy: { mape: 20, bias: "optimistic" },
      }],
    });
    igual(res.status, 200, JSON.stringify(res.corpo));
    igual(res.corpo, { computed: 1, scored: 1 }, "resumo");
    const score = escritas().find((c) => c.caminho === "/rest/v1/forecast_confidence_scores");
    assert(score, "o score de confiança precisa ser gravado");
    igual((JSON.parse(score.corpo) as Linha[])[0].confidence_score, 80, "100 - mape");
  },
});

const SNAPSHOTS_SEM_DONO = [null, "v1"].map((owner_id, i) => ({
  id: `f${i}`,
  owner_id,
  source: "weighted",
  period_start: "2026-01-01",
  period_end: "2026-01-31",
  weighted_amount: 100,
  forecast_accuracy: { mape: 20, bias: "optimistic" },
}));

const scoreAntigo = (owner_id: string | null, source: string) => ({
  owner_id,
  source,
  confidence_score: 99,
  computed_at: "2026-01-01T00:00:00.000Z",
});

Deno.test({
  ...opcoes,
  name: "compute-forecast-accuracy: rodar de novo não duplica o score sem dono (Geral)",
  fn: async () => {
    const scores: Linha[] = [
      scoreAntigo(null, "weighted"),
      scoreAntigo(null, "weighted"),
      scoreAntigo(null, "manual"),
      scoreAntigo("v1", "weighted"),
    ];
    const dados = { forecast_snapshots: SNAPSHOTS_SEM_DONO, forecast_confidence_scores: scores };
    for (let execucao = 0; execucao < 2; execucao++) {
      await new Promise((r) => setTimeout(r, 5));
      igual((await chamar("compute-forecast-accuracy", CRON, {}, dados)).status, 200, "execução");
    }
    igual(
      scores.map((l) => `${l.owner_id}/${l.source}/${l.confidence_score}`).sort(),
      // A rotina atualiza a "Geral" mais recente; a duplicata antiga (duas linhas
      // null/weighted na fixture) não é apagada por ela — nada é apagado aqui.
      ["null/manual/99", "null/weighted/80", "null/weighted/99", "v1/weighted/80"],
      "atualiza a Geral mais recente e não insere outra; nada é apagado",
    );
  },
});

Deno.test({
  ...opcoes,
  name: "compute-forecast-accuracy: se a gravação dos scores falha, o score Geral antigo fica",
  fn: async () => {
    const scores: Linha[] = [scoreAntigo(null, "weighted")];
    await chamar("compute-forecast-accuracy", usuario("jwt-comum"), {}, {
      forecast_snapshots: SNAPSHOTS_SEM_DONO,
      forecast_confidence_scores: scores,
    });
    igual(scores, [scoreAntigo(null, "weighted")], "nada apagado");
  },
});
