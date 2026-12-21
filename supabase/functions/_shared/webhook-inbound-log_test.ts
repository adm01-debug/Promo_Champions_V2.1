// Testes do produtor de `public.webhook_inbound_log`.
//
// O que importa aqui: (1) o desfecho gravado tem de bater com o que a função
// de fato respondeu, dentro do vocabulário do CHECK
// `chk_webhook_inbound_log_outcome_allowed`; (2) falha de log NUNCA pode
// derrubar o webhook.

import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.224.0/assert/mod.ts";

import {
  classificarDesfecho,
  comRegistroDeEntradaWebhook,
  DESFECHOS_ENTRADA,
  extrairContextoEntrada,
  type ClienteDeRegistro,
  type LinhaEntradaWebhook,
  mensagemDeErro,
  registrarEntradaWebhook,
} from "./webhook-inbound-log.ts";

/** Client de mentira: guarda o que seria gravado e simula erro quando pedido. */
function clienteFalso(
  opcoes: { erro?: string; lanca?: boolean } = {},
): { cliente: ClienteDeRegistro; linhas: LinhaEntradaWebhook[] } {
  const linhas: LinhaEntradaWebhook[] = [];
  const cliente = {
    from(tabela: string) {
      assertEquals(tabela, "webhook_inbound_log");
      return {
        insert(linha: LinhaEntradaWebhook) {
          if (opcoes.lanca) throw new Error("conexao caiu");
          linhas.push(linha);
          return Promise.resolve({
            error: opcoes.erro ? { message: opcoes.erro } : null,
          });
        },
      };
    },
  } as unknown as ClienteDeRegistro;
  return { cliente, linhas };
}

function jsonRes(corpo: unknown, status = 200, requestId = "req-1"): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json", "X-Request-Id": requestId },
  });
}

function postJson(
  corpo: unknown,
  headers: Record<string, string> = {},
): Request {
  const texto = JSON.stringify(corpo);
  return new Request("https://edge.test/hook", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: texto,
  });
}

// ─── classificarDesfecho ───────────────────────────────────────────────────

Deno.test("classificarDesfecho só devolve valor aceito pelo CHECK", () => {
  const casos: Array<[number, unknown]> = [
    [200, { ok: true }],
    [200, { ok: true, data: { status: "duplicate_ignored" } }],
    [200, { ok: true, ignored: true }],
    [405, { error: "method_not_allowed" }],
    [500, { ok: false, error: { code: "INTERNAL_ERROR" } }],
    [301, null],
  ];
  for (const [status, corpo] of casos) {
    assert(
      (DESFECHOS_ENTRADA as readonly string[]).includes(
        classificarDesfecho(status, corpo),
      ),
      `desfecho fora do CHECK para status ${status}`,
    );
  }
});

Deno.test("classificarDesfecho: 2xx vira accepted", () => {
  assertEquals(classificarDesfecho(200, { ok: true }), "accepted");
  assertEquals(
    classificarDesfecho(200, { ok: true, data: { status: "processed" } }),
    "accepted",
  );
  assertEquals(classificarDesfecho(201, null), "accepted");
});

Deno.test("classificarDesfecho: duplicata reconhecida nas duas formas", () => {
  // Envelope novo (receive-credit-decision): `data.status`.
  assertEquals(
    classificarDesfecho(200, {
      ok: true,
      data: { status: "duplicate_ignored" },
    }),
    "duplicate",
  );
  // Resposta antiga (receive-quote-webhook): `status` na raiz.
  assertEquals(
    classificarDesfecho(200, { status: "duplicate_ignored" }),
    "duplicate",
  );
});

Deno.test("classificarDesfecho: ignorado de propósito não conta como aceito", () => {
  // multichannel-status-webhook responde 200 com `ignored: true`.
  assertEquals(classificarDesfecho(200, { ok: true, ignored: true }), "ignored");
  assertEquals(classificarDesfecho(200, { status: "ignored_event" }), "ignored");
});

Deno.test("classificarDesfecho: 4xx é rejected e 5xx é error", () => {
  assertEquals(classificarDesfecho(401, { error: "hmac_mismatch" }), "rejected");
  assertEquals(classificarDesfecho(405, { error: "method_not_allowed" }), "rejected");
  assertEquals(classificarDesfecho(413, { error: "payload_too_large" }), "rejected");
  assertEquals(classificarDesfecho(422, { ok: false, error: {} }), "rejected");
  assertEquals(classificarDesfecho(500, { ok: false, error: {} }), "error");
  assertEquals(classificarDesfecho(503, null), "error");
});

Deno.test("classificarDesfecho: 200 com ok:false não passa por aceito", () => {
  assertEquals(classificarDesfecho(200, { ok: false, error: "falhou" }), "rejected");
});

// ─── mensagemDeErro ────────────────────────────────────────────────────────

Deno.test("mensagemDeErro cobre as três formas de erro do repo", () => {
  assertEquals(mensagemDeErro({ error: "method_not_allowed" }), "method_not_allowed");
  assertEquals(
    mensagemDeErro({ ok: false, error: { code: "UNAUTHORIZED", message: "hmac_mismatch" } }),
    "UNAUTHORIZED: hmac_mismatch",
  );
  assertEquals(mensagemDeErro({ message: "falha ao aplicar" }), "falha ao aplicar");
  assertEquals(mensagemDeErro(null), null);
  assertEquals(mensagemDeErro({ ok: true }), null);
});

// ─── extrairContextoEntrada ────────────────────────────────────────────────

Deno.test("extrairContextoEntrada prefere header e cai para o corpo", () => {
  const porHeader = extrairContextoEntrada(
    new Headers({ "x-webhook-event": "credito.decidido", "x-correlation-key": "abc" }),
    { event: "outro", correlation_key: "xyz" },
  );
  assertEquals(porHeader, { event: "credito.decidido", correlationKey: "abc" });

  const porCorpo = extrairContextoEntrada(new Headers(), {
    event: "design.atualizado",
    correlation_key: "design-7",
  });
  assertEquals(porCorpo, { event: "design.atualizado", correlationKey: "design-7" });

  // receive-quote-webhook nomeia o evento de `action`.
  const porAction = extrairContextoEntrada(new Headers(), { action: "quote.created" });
  assertEquals(porAction, { event: "quote.created", correlationKey: null });

  assertEquals(extrairContextoEntrada(new Headers(), null), {
    event: null,
    correlationKey: null,
  });
});

// ─── registrarEntradaWebhook ───────────────────────────────────────────────

Deno.test("registrarEntradaWebhook devolve false sem derrubar quando o banco recusa", async () => {
  const linha: LinhaEntradaWebhook = {
    source: "gift_store",
    event: null,
    correlation_key: null,
    outcome: "accepted",
    http_status: 200,
    request_id: null,
    error_message: null,
    payload_size: 10,
  };
  assertEquals(await registrarEntradaWebhook(null, linha), false);
  assertEquals(
    await registrarEntradaWebhook(clienteFalso({ erro: "permission denied" }).cliente, linha),
    false,
  );
  assertEquals(await registrarEntradaWebhook(clienteFalso({ lanca: true }).cliente, linha), false);
  assertEquals(await registrarEntradaWebhook(clienteFalso().cliente, linha), true);
});

// ─── comRegistroDeEntradaWebhook ───────────────────────────────────────────

Deno.test("comRegistroDeEntradaWebhook grava a linha que o painel lê", async () => {
  const { cliente, linhas } = clienteFalso();
  const handler = comRegistroDeEntradaWebhook(
    { source: "promo_finance", cliente },
    () => Promise.resolve(jsonRes({ ok: true, data: { status: "aplicado" } }, 200, "req-42")),
  );

  const res = await handler(
    postJson(
      { event: "credito.decidido", correlation_key: "analise-9", payload: {} },
      { "x-webhook-event": "credito.decidido", "x-correlation-key": "analise-9" },
    ),
  );

  assertEquals(res.status, 200);
  assertEquals(linhas.length, 1);
  const linha = linhas[0];
  assertEquals(linha.source, "promo_finance");
  assertEquals(linha.event, "credito.decidido");
  assertEquals(linha.correlation_key, "analise-9");
  assertEquals(linha.outcome, "accepted");
  assertEquals(linha.http_status, 200);
  assertEquals(linha.request_id, "req-42");
  assertEquals(linha.error_message, null);
  assert(linha.payload_size !== null && linha.payload_size > 0);
});

Deno.test("comRegistroDeEntradaWebhook registra a recusa com a mensagem", async () => {
  const { cliente, linhas } = clienteFalso();
  const handler = comRegistroDeEntradaWebhook(
    { source: "promogifts", cliente },
    () =>
      Promise.resolve(
        jsonRes({ ok: false, error: { code: "UNAUTHORIZED", message: "hmac_mismatch" } }, 401),
      ),
  );

  const res = await handler(postJson({ event: "quote.synced" }));

  assertEquals(res.status, 401);
  assertEquals(linhas[0].outcome, "rejected");
  assertEquals(linhas[0].http_status, 401);
  assertEquals(linhas[0].error_message, "UNAUTHORIZED: hmac_mismatch");
});

Deno.test("comRegistroDeEntradaWebhook aceita source derivada da requisição", async () => {
  const { cliente, linhas } = clienteFalso();
  const handler = comRegistroDeEntradaWebhook(
    {
      source: (req) => (req.headers.get("x-webhook-event") ? "promogifts" : "v4"),
      cliente,
    },
    () => Promise.resolve(jsonRes({ ok: true }, 200)),
  );

  await handler(postJson({ a: 1 }));
  await handler(postJson({ a: 1 }, { "x-webhook-event": "quote.synced" }));

  assertEquals(linhas.map((l) => l.source), ["v4", "promogifts"]);
});

Deno.test("comRegistroDeEntradaWebhook não consome o corpo do handler", async () => {
  const { cliente, linhas } = clienteFalso();
  let lidoPeloHandler: string | null = null;
  const handler = comRegistroDeEntradaWebhook(
    { source: "gift_store", cliente },
    async (req) => {
      lidoPeloHandler = await req.text();
      return jsonRes({ ok: true }, 200);
    },
  );

  await handler(postJson({ action: "quote.created" }));

  assertEquals(lidoPeloHandler, JSON.stringify({ action: "quote.created" }));
  assertEquals(linhas[0].event, "quote.created");
});

Deno.test("comRegistroDeEntradaWebhook devolve a resposta mesmo com o log quebrado", async () => {
  const handler = comRegistroDeEntradaWebhook(
    { source: "gift_store", cliente: clienteFalso({ lanca: true }).cliente },
    () => Promise.resolve(jsonRes({ ok: true, data: { quote_id: "q1" } }, 200)),
  );

  const res = await handler(postJson({ action: "quote.created" }));

  assertEquals(res.status, 200);
  assertEquals(await res.json(), { ok: true, data: { quote_id: "q1" } });
});

Deno.test("comRegistroDeEntradaWebhook ignora preflight", async () => {
  const { cliente, linhas } = clienteFalso();
  const handler = comRegistroDeEntradaWebhook(
    { source: "gift_store", cliente },
    () => Promise.resolve(new Response("ok")),
  );

  const res = await handler(new Request("https://edge.test/hook", { method: "OPTIONS" }));

  assertEquals(res.status, 200);
  assertEquals(linhas.length, 0);
});

Deno.test("comRegistroDeEntradaWebhook registra método não permitido (sem corpo)", async () => {
  const { cliente, linhas } = clienteFalso();
  const handler = comRegistroDeEntradaWebhook(
    { source: "promogifts", cliente },
    () => Promise.resolve(jsonRes({ error: "method_not_allowed" }, 405)),
  );

  await handler(new Request("https://edge.test/hook", { method: "GET" }));

  assertEquals(linhas[0].outcome, "rejected");
  assertEquals(linhas[0].http_status, 405);
  assertEquals(linhas[0].error_message, "method_not_allowed");
  assertEquals(linhas[0].payload_size, null);
});

Deno.test("comRegistroDeEntradaWebhook tolera resposta que não é JSON", async () => {
  const { cliente, linhas } = clienteFalso();
  const handler = comRegistroDeEntradaWebhook(
    { source: "multichannel", cliente },
    () =>
      Promise.resolve(
        new Response("desafio-meta", { headers: { "Content-Type": "text/plain" } }),
      ),
  );

  await handler(new Request("https://edge.test/hook?hub.challenge=1", { method: "GET" }));

  assertEquals(linhas[0].outcome, "accepted");
  assertEquals(linhas[0].error_message, null);
});
