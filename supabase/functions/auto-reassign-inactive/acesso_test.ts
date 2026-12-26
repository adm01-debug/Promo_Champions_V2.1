// Quem pode disparar a reatribuição, e o que o `dryRun` da tela faz. O handler
// roda de verdade; só o Supabase (fetch) é simulado.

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

let gestor = false;
let ligado = true;
let reatribuicoes = 0;

const resposta = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

globalThis.fetch = (async (input: Request | URL | string, init?: RequestInit) => {
  const req = new Request(input, init);
  const url = new URL(req.url);
  if (url.pathname === "/auth/v1/user") {
    return req.headers.get("Authorization") === "Bearer jwt-do-usuario"
      ? resposta({ id: "u1", role: "authenticated" })
      : resposta({ message: "invalid" }, 401);
  }
  if (url.pathname.endsWith("/rpc/is_admin_or_manager")) return resposta(gestor);
  if (url.pathname.endsWith("/rpc/reassign_inactive_client_portfolio")) {
    reatribuicoes++;
    return resposta([{ portfolio_id: "p" }]);
  }
  if (url.pathname.endsWith("/portfolio_settings")) {
    return resposta([{ setting_key: "auto_reassign_inactive", setting_value: String(ligado) }]);
  }
  if (url.pathname.endsWith("/client_portfolio")) {
    return url.searchParams.get("status") === "eq.inactive"
      ? resposta([
        { id: "p1", client_id: "c1", salesperson_id: "antigo", last_purchase_date: null },
        { id: "p2", client_id: "c2", salesperson_id: "antigo", last_purchase_date: null },
      ])
      : resposta([]);
  }
  if (url.pathname.endsWith("/salespeople")) return resposta([{ id: "novo", name: "Novo" }]);
  if (url.pathname.endsWith("/sales")) return resposta([]);
  throw new Error(`chamada inesperada: ${req.url}`);
}) as typeof fetch;

await import("./index.ts");

async function chamar(token: string | null, body: unknown = {}) {
  const res = await handler(
    new Request("http://edge.teste/auto-reassign-inactive", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(body),
    }),
  );
  return { status: res.status, body: await res.json() };
}

Deno.test({
  name: "sem sessão 401 e usuário comum 403, sem tocar na carteira",
  sanitizeOps: false,
  sanitizeResources: false,
  fn: async () => {
    gestor = false;
    const semSessao = await chamar(null);
    assertEquals([semSessao.status, semSessao.body.error.code], [401, "UNAUTHORIZED"]);
    const tokenFalso = await chamar("jwt-forjado");
    assertEquals(tokenFalso.status, 401);
    const comum = await chamar("jwt-do-usuario");
    assertEquals([comum.status, comum.body.error.code], [403, "FORBIDDEN"]);
    assertEquals(reatribuicoes, 0);
  },
});

Deno.test({
  name: "admin/gestor: dryRun só conta; sem dryRun reatribui",
  sanitizeOps: false,
  sanitizeResources: false,
  fn: async () => {
    gestor = true;
    ligado = true;
    const previa = await chamar("jwt-do-usuario", { dryRun: true });
    assertEquals([previa.status, previa.body.dry_run, previa.body.eligible], [200, true, 2]);
    assertEquals(reatribuicoes, 0, "dryRun não pode gravar:");

    const execucao = await chamar("jwt-do-usuario");
    assertEquals([execucao.status, execucao.body.reassigned], [200, 2]);
    assertEquals(reatribuicoes, 2);
  },
});

Deno.test({
  name: "desligada nas configurações: o botão não força a reatribuição",
  sanitizeOps: false,
  sanitizeResources: false,
  fn: async () => {
    gestor = true;
    ligado = false;
    reatribuicoes = 0;
    const res = await chamar("jwt-do-usuario");
    assertEquals([res.status, res.body.enabled, res.body.reassigned], [200, false, 0]);
    assertEquals(reatribuicoes, 0);
  },
});
