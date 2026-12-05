import { validarTokenRenovado } from "./validacao-token.ts";

function assert(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(mensagem);
}

const AGORA = Date.parse("2026-12-02T12:00:00.000Z");

// O bug: refreshAccessToken devolvia o que estava no banco só porque o
// bitrix24-oauth respondeu 2xx. Com a gravação falhando, o que voltava era o
// token EXPIRADO, reenviado em seguida -> 401 novamente, culpa jogada na API.
Deno.test("validarTokenRenovado recusa token que continua expirado", () => {
  const r = validarTokenRenovado({
    accessToken: "token-velho",
    expiresAt: "2026-12-02T11:00:00.000Z",
    agoraMs: AGORA,
  });
  assert(!r.usavel, "token expirado nao pode passar como renovado");
  assert(r.motivo === "token_persistido_ja_expirado", `motivo: ${r.motivo}`);
});

Deno.test("validarTokenRenovado recusa token identico ao anterior", () => {
  const r = validarTokenRenovado({
    accessToken: "token-velho",
    expiresAt: "2026-12-02T13:00:00.000Z",
    tokenAnterior: "token-velho",
    agoraMs: AGORA,
  });
  assert(!r.usavel, "token inalterado nao e prova de renovacao");
  assert(r.motivo === "token_inalterado_apos_refresh", `motivo: ${r.motivo}`);
});

Deno.test("validarTokenRenovado recusa expiracao ausente ou invalida", () => {
  for (const expiresAt of [null, "sem-data"]) {
    const r = validarTokenRenovado({
      accessToken: "token-novo",
      expiresAt,
      agoraMs: AGORA,
    });
    assert(!r.usavel, `expiresAt=${String(expiresAt)} deveria ser recusado`);
    assert(
      r.motivo === "expiracao_ausente_ou_invalida",
      `motivo inesperado: ${r.motivo}`,
    );
  }
});

Deno.test("validarTokenRenovado recusa banco sem access_token", () => {
  const r = validarTokenRenovado({
    accessToken: null,
    expiresAt: "2026-12-02T13:00:00.000Z",
    agoraMs: AGORA,
  });
  assert(!r.usavel, "sem token no banco nao ha renovacao");
  assert(r.motivo === "sem_access_token_no_banco", `motivo: ${r.motivo}`);
});

Deno.test("validarTokenRenovado aceita par novo com expiracao futura", () => {
  const r = validarTokenRenovado({
    accessToken: "token-novo",
    expiresAt: "2026-12-02T13:00:00.000Z",
    tokenAnterior: "token-velho",
    agoraMs: AGORA,
  });
  assert(r.usavel, `renovacao valida foi recusada: ${r.motivo}`);
});
