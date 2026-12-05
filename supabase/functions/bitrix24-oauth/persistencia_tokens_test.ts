import {
  persistirTokensBitrix24,
  type GravadorPortfolioSettings,
} from "./persistencia-tokens.ts";

function assert(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(mensagem);
}

/** Gravador falso: registra o que receberia e devolve o resultado combinado. */
function gravadorFalso(resultado: {
  data: unknown[] | null;
  error: { message: string } | null;
}) {
  const recebidas: Array<Record<string, string>> = [];
  const gravador: GravadorPortfolioSettings = {
    from: () => ({
      upsert: (linhas: Array<Record<string, string>>) => {
        recebidas.push(...linhas);
        return { select: () => Promise.resolve(resultado) };
      },
    }),
  };
  return { gravador, recebidas };
}

// Antes do T16 o upsert era disparado sem checar o retorno e o callback/refresh
// respondiam sucesso mesmo sem nada gravado — o bitrix24-sync então reusava o
// access_token expirado. A persistência agora precisa delatar a falha.
Deno.test("persistirTokensBitrix24 delata erro de gravacao em vez de dizer sucesso", async () => {
  const { gravador } = gravadorFalso({
    data: null,
    error: { message: "permission denied for table portfolio_settings" },
  });

  const falha = await persistirTokensBitrix24(gravador, {
    access_token: "novo-access",
    refresh_token: "novo-refresh",
    expires_in: 3600,
  });

  assert(falha !== null, "gravacao com erro nao pode devolver sucesso");
  assert(
    falha.startsWith("bitrix24_token_persist_failed:"),
    `motivo inesperado: ${falha}`,
  );
});

Deno.test("persistirTokensBitrix24 recusa gravacao parcial (RLS filtra linha)", async () => {
  const { gravador } = gravadorFalso({
    data: [{ setting_key: "bitrix24_access_token" }],
    error: null,
  });

  const falha = await persistirTokensBitrix24(gravador, {
    access_token: "novo-access",
    refresh_token: "novo-refresh",
    expires_in: 3600,
  });

  assert(
    falha === "SEM_PERMISSAO:bitrix24_token_persist_incompleto",
    `esperava SEM_PERMISSAO, veio: ${falha}`,
  );
});

// `setting_value` e NOT NULL (supabase/schema.sql:3575): payload incompleto do
// Bitrix24 derrubaria o lote inteiro e deixaria o token antigo no banco.
Deno.test("persistirTokensBitrix24 nao tenta gravar payload sem refresh_token", async () => {
  const { gravador, recebidas } = gravadorFalso({ data: [], error: null });

  const falha = await persistirTokensBitrix24(gravador, {
    access_token: "novo-access",
    expires_in: 3600,
  });

  assert(
    falha === "bitrix24_token_sem_refresh_token",
    `esperava recusa por refresh_token, veio: ${falha}`,
  );
  assert(recebidas.length === 0, "nao deve escrever nada com payload invalido");
});

Deno.test("persistirTokensBitrix24 nao tenta gravar expires_in ausente ou invalido", async () => {
  for (const expiresIn of [undefined, 0, -10, "abc"]) {
    const { gravador, recebidas } = gravadorFalso({ data: [], error: null });
    const falha = await persistirTokensBitrix24(gravador, {
      access_token: "novo-access",
      refresh_token: "novo-refresh",
      expires_in: expiresIn,
    });
    assert(
      falha === "bitrix24_token_sem_expires_in",
      `expires_in=${String(expiresIn)} deveria ser recusado, veio: ${falha}`,
    );
    assert(recebidas.length === 0, "nao deve escrever nada com expiracao invalida");
  }
});

Deno.test("persistirTokensBitrix24 grava o par completo e a expiracao calculada", async () => {
  const { gravador, recebidas } = gravadorFalso({
    data: [{}, {}, {}],
    error: null,
  });
  const agoraMs = Date.parse("2026-12-02T12:00:00.000Z");

  const falha = await persistirTokensBitrix24(
    gravador,
    { access_token: "novo-access", refresh_token: "novo-refresh", expires_in: 3600 },
    agoraMs,
  );

  assert(falha === null, `esperava sucesso, veio: ${falha}`);
  const porChave = new Map(recebidas.map((l) => [l.setting_key, l.setting_value]));
  assert(
    porChave.get("bitrix24_access_token") === "novo-access",
    "access_token novo nao foi gravado",
  );
  assert(
    porChave.get("bitrix24_refresh_token") === "novo-refresh",
    "refresh_token novo nao foi gravado",
  );
  assert(
    porChave.get("bitrix24_token_expires") === "2026-12-02T13:00:00.000Z",
    `expiracao calculada errada: ${porChave.get("bitrix24_token_expires")}`,
  );
});
