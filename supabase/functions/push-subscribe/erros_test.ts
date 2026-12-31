// Erros da push-subscribe no formato único, sem a mensagem da exceção no corpo do 500.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

type Handler = (req: Request) => Promise<Response>;
let handler: Handler | undefined;
const original = Deno.serve;
Deno.serve = ((h: Handler) => {
  handler = h;
  return {};
}) as unknown as typeof Deno.serve;
await import("./index.ts");
Deno.serve = original;

async function chamar(corpo: unknown) {
  const r = await handler!(
    new Request("http://supabase.teste/functions/v1/push-subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    }),
  );
  return { status: r.status, corpo: await r.json() };
}

/** Roda sem a configuração do service client e devolve o que havia no ambiente. */
async function semServiceClient(fn: () => Promise<void>) {
  const antes = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  Deno.env.delete("SUPABASE_SERVICE_ROLE_KEY");
  try {
    await fn();
  } finally {
    if (antes !== undefined) Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", antes);
  }
}

async function comServiceClient(fn: () => Promise<void>) {
  Deno.env.set("SUPABASE_URL", "http://supabase.teste");
  Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "chave-servico-de-teste");
  await fn();
}

const opcoes = { sanitizeOps: false, sanitizeResources: false };

Deno.test({ ...opcoes, name: "acao invalida responde no formato unico, ainda 400", fn: () =>
  comServiceClient(async () => {
    const r = await chamar({ action: "outra" });
    assertEquals([r.status, r.corpo.ok, r.corpo.error.code, r.corpo.error.message], [400, false, "BAD_REQUEST", "dados_invalidos"]);
    assertEquals(r.corpo.error.details[0].field, "action");
  }) });

Deno.test({ ...opcoes, name: "unsubscribe com subscription sobrando continua chegando a autenticacao", fn: () =>
  comServiceClient(async () => {
    const r = await chamar({ action: "unsubscribe", subscription: { endpoint: 1 } });
    assertEquals([r.status, r.corpo.error.code], [401, "UNAUTHORIZED"]);
  }) });

Deno.test({ ...opcoes, name: "falha interna nao devolve a mensagem da excecao", fn: () =>
  semServiceClient(async () => {
    const r = await chamar({ action: "get-vapid-key" });
    assertEquals([r.status, r.corpo.error], [500, { code: "INTERNAL_ERROR", message: "internal_error" }]);
  }) });
