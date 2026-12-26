// Token de time só lista e cria vendedor no próprio time. O handler roda de
// verdade; só o Supabase (fetch) é simulado.

function assertEquals(obtido: unknown, esperado: unknown, mensagem = "") {
  const a = JSON.stringify(obtido);
  const b = JSON.stringify(esperado);
  if (a !== b) throw new Error(`${mensagem} esperado ${b}, obtido ${a}`);
}

// Ambiente simulado: os clients só precisam de um valor não vazio.
Deno.env.get = (nome: string) =>
  nome.startsWith("SUPABASE_") ? "http://supabase.teste" : undefined;

let handler!: (req: Request) => Promise<Response>;
Deno.serve = ((h: typeof handler) => {
  handler = h;
  return {};
}) as unknown as typeof Deno.serve;

let timeDoToken: string | null = "time-a";
let sdrDoTime: string | null = "sdr-a";
let falhaNoVinculo = false;
let escritas: string[] = [];
let filtrosDeListagem: URLSearchParams[] = [];

const resposta = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

globalThis.fetch = (async (input: Request | URL | string, init?: RequestInit) => {
  const req = new Request(input, init);
  const url = new URL(req.url);
  const tabela = url.pathname.split("/").pop();
  const corpo = req.method === "GET" ? null : await req.text();

  if (tabela === "validate_api_token") {
    return resposta([{ token_id: "t1", team_id: timeDoToken, company_name: "Teste" }]);
  }
  if (tabela === "teams" && req.method === "GET") {
    return resposta([{ id: "time-a", name: "A", sdr_id: sdrDoTime }]);
  }
  if (tabela === "team_closers" && req.method === "GET") return resposta([{ closer_id: "closer-a" }]);
  if (tabela === "salespeople" && req.method === "GET") {
    if (!url.searchParams.has("email")) filtrosDeListagem.push(url.searchParams);
    return resposta([]);
  }

  escritas.push(`${req.method} ${tabela} ${url.search} ${corpo ?? ""}`);
  if (tabela === "salespeople" && req.method === "POST") {
    return resposta({ id: "novo", name: "N", email: "n@x.com", role: "closer" }, 201);
  }
  if (tabela === "salespeople" && req.method === "DELETE") return resposta([]);
  if (falhaNoVinculo) return resposta({ message: "falhou" }, 400);
  if (tabela === "team_closers") return resposta([], 201);
  if (tabela === "teams") return resposta([{ id: "time-a" }]);
  throw new Error(`chamada inesperada: ${req.method} ${req.url}`);
}) as typeof fetch;

await import("./index.ts");

async function chamar(method: string, rota: string, body?: unknown) {
  escritas = [];
  filtrosDeListagem = [];
  const res = await handler(
    new Request(`http://edge.teste/ranking-api/v2/${rota}`, {
      method,
      headers: { Authorization: "Bearer token-do-integrador" },
      body: body ? JSON.stringify(body) : undefined,
    }),
  );
  return { status: res.status, body: await res.json() };
}

const caso = (name: string, fn: () => Promise<void>) =>
  Deno.test({
    name,
    sanitizeOps: false,
    sanitizeResources: false,
    fn: async () => {
      timeDoToken = "time-a";
      sdrDoTime = "sdr-a";
      falhaNoVinculo = false;
      await fn();
    },
  });

const novo = (role?: string) => ({ name: "Novo", email: "n@x.com", role });

caso("GET users: token de time filtra pelos membros ativos do time", async () => {
  const res = await chamar("GET", "users");
  assertEquals(res.status, 200);
  assertEquals(filtrosDeListagem.map((p) => p.get("id")), ["in.(sdr-a,closer-a)"]);
  assertEquals(filtrosDeListagem[0].get("is_active"), "eq.true");
});

caso("GET users: token de empresa continua vendo todos os ativos", async () => {
  timeDoToken = null;
  await chamar("GET", "users");
  assertEquals(filtrosDeListagem.map((p) => p.get("id")), [null]);
});

caso("user/create com token de time: closer e hybrid entram no time do token", async () => {
  for (const role of ["closer", undefined]) {
    const res = await chamar("POST", "user/create", novo(role));
    assertEquals(res.status, 200);
    assertEquals(escritas.length, 2);
    assertEquals(escritas[1].includes('{"team_id":"time-a","closer_id":"novo"}'), true, escritas[1]);
  }
});

caso("user/create sdr: ocupa a vaga vazia e recusa se o time já tem SDR", async () => {
  const ocupada = await chamar("POST", "user/create", novo("sdr"));
  assertEquals([ocupada.status, ocupada.body.error.code], [409, "CONFLICT"]);
  assertEquals(escritas, []);

  sdrDoTime = null;
  const res = await chamar("POST", "user/create", novo("sdr"));
  assertEquals(res.status, 200);
  assertEquals(escritas[1].startsWith("PATCH teams"), true, escritas[1]);
  assertEquals(escritas[1].includes("id=eq.time-a&sdr_id=is.null"), true, escritas[1]);
});

caso("user/create: se o vínculo falha, o vendedor criado é desfeito", async () => {
  falhaNoVinculo = true;
  const res = await chamar("POST", "user/create", novo("closer"));
  assertEquals([res.status, res.body.error.message], [400, "db_error"]);
  assertEquals(escritas[2].startsWith("DELETE salespeople ?id=eq.novo"), true, escritas[2]);
});

caso("user/create com token de empresa não vincula a time nenhum", async () => {
  timeDoToken = null;
  const res = await chamar("POST", "user/create", novo("closer"));
  assertEquals(res.status, 200);
  assertEquals(escritas.length, 1);
});
