// D028: o cron analyze-win-loss-daily chamava a edge com o bearer anon do
// pg_cron, que getUserClient rejeita — todo disparo dava 401 e o pipeline de
// win/loss ficava congelado sem ninguém perceber. O decideCaller aceita o cron
// pelo segredo compartilhado e mantém admin/manager para o botão da tela.
import { assertEquals } from "jsr:@std/assert@1";
import { decideCaller } from "./index.ts";
import { UnauthorizedError } from "../_shared/auth-client.ts";

const SEGREDO = "segredo-de-teste-do-coaching";

function adminFalso(segredo: string | null) {
  return {
    from: (_tabela: string) => ({
      select: (_cols: string) => ({
        eq: (_col: string, _val: string) => ({
          maybeSingle: () =>
            Promise.resolve({ data: segredo === null ? null : { value: segredo }, error: null }),
        }),
      }),
    }),
  };
}

function semBearer() {
  return new Request("https://exemplo.test/analyze-win-loss", { method: "POST" });
}

Deno.test("cron com o segredo certo entra sem usuário", async () => {
  const req = new Request("https://exemplo.test/analyze-win-loss", {
    method: "POST",
    headers: { "X-Cron-Secret": SEGREDO },
  });
  const r = await decideCaller(req, adminFalso(SEGREDO));
  assertEquals(r.caller, null);
  assertEquals(r.erro, undefined);
});

Deno.test("segredo errado não entra", async () => {
  const req = new Request("https://exemplo.test/analyze-win-loss", {
    method: "POST",
    headers: { "X-Cron-Secret": "errado" },
  });
  const r = await decideCaller(req, adminFalso(SEGREDO));
  assertEquals(r.erro, "unauthorized");
});

Deno.test("sem bearer e sem segredo não entra", async () => {
  const r = await decideCaller(semBearer(), adminFalso(SEGREDO));
  assertEquals(r.erro, "unauthorized");
});

Deno.test("segredo não cadastrado no banco recusa o cron", async () => {
  const req = new Request("https://exemplo.test/analyze-win-loss", {
    method: "POST",
    headers: { "X-Cron-Secret": SEGREDO },
  });
  const r = await decideCaller(req, adminFalso(null));
  assertEquals(r.erro, "unauthorized");
});

Deno.test("bearer inválido (expirado/forjado) não cai no caminho do cron", async () => {
  // getUserClient recusa antes de chamar a rede quando falta configuração do
  // projeto (ambiente do runner de CI). O que importa aqui é que o erro NÃO é
  // UnauthorizedError — ou seja, não virou caminho do cron — e que o admin
  // nunca foi consultado para liberar o request.
  let adminConsultado = false;
  const adminEspiao = {
    from: (_t: string) => {
      adminConsultado = true;
      return adminFalso(SEGREDO).from(_t);
    },
  };
  const req = new Request("https://exemplo.test/analyze-win-loss", {
    method: "POST",
    headers: { Authorization: "Bearer token-invalido" },
  });
  const erro = await decideCaller(req, adminEspiao).then(
    () => null,
    (e: unknown) => e,
  );
  assertEquals(erro instanceof UnauthorizedError, false);
  assertEquals(adminConsultado, false);
});