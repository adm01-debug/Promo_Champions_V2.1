// CT-01 — Teste de contrato: versionamento v1/v2 e compatibilidade retroativa.
//
// A pergunta que este arquivo responde: publicar a v2 de um webhook quebra quem
// ainda fala v1? A resposta tem de continuar sendo "não" enquanto a v1 estiver
// marcada como `atual` no registro.
//
// Cobre:
//   - emissor que não manda `x-contract-version` cai na versão padrão;
//   - payload v1 continua aceito na v1 depois de a v2 existir;
//   - payload v1 é recusado na v2 (a v2 cobra os campos novos) — é o que prova
//     que as duas versões não são a mesma coisa com outro nome;
//   - payload v2 também passa na v1, então migrar não exige virada atômica;
//   - versão desconhecida recusa dizendo o que o endpoint aceita, em vez de
//     cair calada numa versão qualquer;
//   - versão descontinuada ainda responde, com aviso e data de corte.

import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  CABECALHO_VERSAO_DE_CONTRATO,
  CONTRATOS_DE_ENTRADA,
  type ContratoDeEntrada,
  respostaDeVersaoRecusada,
  resolverVersaoDeContrato,
  versaoFoiRecusada,
  versaoPedidaNoRequest,
} from "./contract-registry.ts";
import { validateWebhookPayload } from "./webhook-validator.ts";

const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";

/** Endpoints que hoje têm mais de uma versão registrada. */
const VERSIONADOS = Object.entries(CONTRATOS_DE_ENTRADA).filter(
  ([, c]) => Object.keys(c.versoes).length > 1,
);

Deno.test("existe pelo menos um contrato com duas versões (v1/v2)", () => {
  assert(
    VERSIONADOS.length > 0,
    "nenhum contrato versionado: o registro perderia o sentido de ter versões",
  );
});

Deno.test("sem cabeçalho de versão, resolve a versão padrão", () => {
  for (const [nome, contrato] of Object.entries(CONTRATOS_DE_ENTRADA)) {
    for (const pedida of [undefined, null, "", "   "]) {
      const r = resolverVersaoDeContrato(contrato, pedida);
      assert(!versaoFoiRecusada(r), `${nome}: recusou a ausência de versão`);
      assertEquals(r.versao, contrato.versao_padrao, `${nome}: versão resolvida`);
    }
  }
});

Deno.test("cabeçalho escolhe a versão e nunca cai em outra calada", () => {
  for (const [nome, contrato] of Object.entries(CONTRATOS_DE_ENTRADA)) {
    for (const versao of Object.keys(contrato.versoes)) {
      const r = resolverVersaoDeContrato(contrato, versao);
      assert(!versaoFoiRecusada(r), `${nome}: recusou a própria versão ${versao}`);
      assertEquals(r.versao, versao, `${nome}: resolveu ${r.versao} para o pedido ${versao}`);
    }
  }
});

Deno.test("versão desconhecida é recusada com a lista do que o endpoint aceita", async () => {
  const contrato = CONTRATOS_DE_ENTRADA["receive-quote-sync"];
  const r = resolverVersaoDeContrato(contrato, "9.9.9");
  assert(versaoFoiRecusada(r), "aceitou versão inexistente");
  assertEquals(r.erro[0].field, CABECALHO_VERSAO_DE_CONTRATO);
  assertEquals(r.erro[0].code, "unknown_contract_version");
  assertEquals(r.versoes_aceitas.sort(), ["1.0.0", "2.0.0"]);

  // A recusa sai na mesma forma das demais falhas de validação.
  const res = respostaDeVersaoRecusada(r, { requestId: "req-versao-1" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertEquals(corpo.ok, false);
  assertEquals(corpo.error.code, "VALIDATION_ERROR");
  assertEquals(corpo.error.fields[0].field, CABECALHO_VERSAO_DE_CONTRATO);
  assertEquals(corpo.error.fields[0].code, "unknown_contract_version");
  assertEquals(corpo.request_id, "req-versao-1");
});

Deno.test("a versão padrão é a mais antiga ainda aceita", () => {
  // Publicar uma v2 NÃO pode mover o emissor que nunca pediu versão: enquanto a
  // v1 estiver `atual`, ela continua sendo o padrão.
  for (const [nome, contrato] of VERSIONADOS) {
    const atuais = Object.entries(contrato.versoes)
      .filter(([, v]) => v.estado === "atual")
      .map(([v]) => v)
      .sort();
    assertEquals(
      contrato.versao_padrao,
      atuais[0],
      `${nome}: versão padrão ${contrato.versao_padrao} não é a mais antiga ainda aceita (${
        atuais.join(", ")
      })`,
    );
  }
});

Deno.test("payload v1 continua aceito na v1 e é recusado na v2", () => {
  const payloadsV1: Record<string, Record<string, unknown>> = {
    "receive-quote-sync": {
      event: "quote.updated",
      correlation_key: "gifts:quote:1",
      payload: { quote_id: UUID_A },
    },
    "receive-catalog-sync": {
      event: "catalog.synced",
      payload: { products: [{ sku: "SKU-1" }] },
    },
  };

  for (const [nome, payload] of Object.entries(payloadsV1)) {
    const contrato = CONTRATOS_DE_ENTRADA[nome];
    const v1 = contrato.versoes["1.0.0"];
    const v2 = contrato.versoes["2.0.0"];
    assert(v1?.schema && v2?.schema, `${nome}: faltam schemas de v1/v2`);

    const naV1 = validateWebhookPayload(v1.schema!, payload, "1.0.0");
    assertEquals(
      naV1.success,
      true,
      `${nome}: payload v1 deixou de ser aceito na v1 — ${JSON.stringify(naV1.details)}`,
    );

    const naV2 = validateWebhookPayload(v2.schema!, payload, "2.0.0");
    assertEquals(naV2.success, false, `${nome}: v2 aceitou payload sem os campos novos`);
    const campos = (naV2.details ?? []).map((d) => d.field);
    assert(
      campos.includes("correlacao_id"),
      `${nome}: v2 reprovou sem apontar correlacao_id (${campos.join(", ")})`,
    );
  }
});

Deno.test("payload v2 também passa na v1: migração não precisa ser atômica", () => {
  const payloadsV2: Record<string, Record<string, unknown>> = {
    "receive-quote-sync": {
      event: "quote.updated",
      correlation_key: "gifts:quote:1",
      payload: { quote_id: UUID_A },
      correlacao_id: UUID_B,
      origem: "promo_gifts",
    },
    "receive-catalog-sync": {
      event: "catalog.synced",
      payload: { products: [{ sku: "SKU-1" }] },
      correlacao_id: UUID_B,
      origem: "promo_gifts_v4",
    },
  };

  for (const [nome, payload] of Object.entries(payloadsV2)) {
    const contrato = CONTRATOS_DE_ENTRADA[nome];
    for (const versao of ["1.0.0", "2.0.0"]) {
      const schema = contrato.versoes[versao]?.schema;
      assert(schema, `${nome}: sem schema na ${versao}`);
      const r = validateWebhookPayload(schema!, payload, versao);
      assertEquals(
        r.success,
        true,
        `${nome} v${versao}: recusou payload v2 — ${JSON.stringify(r.details)}`,
      );
    }
  }
});

Deno.test("versão descontinuada responde com aviso e data de corte", () => {
  // Nenhuma versão está descontinuada hoje; o comportamento é exercitado com um
  // contrato de teste, para a regra já estar travada quando a primeira for.
  const contratoFicticio: ContratoDeEntrada = {
    funcao: "receive-quote-sync",
    emissor: "fixture de teste",
    versao_padrao: "2.0.0",
    versoes: {
      "1.0.0": { estado: "descontinuada", aceita_ate: "2027-06-30" },
      "2.0.0": { estado: "atual" },
    },
  };

  const antiga = resolverVersaoDeContrato(contratoFicticio, "1.0.0");
  assert(!versaoFoiRecusada(antiga), "versão descontinuada não pode ser recusada de imediato");
  assertEquals(antiga.versao, "1.0.0");
  assertEquals(antiga.estado, "descontinuada");
  assert(antiga.aviso?.includes("2027-06-30"), `aviso sem data de corte: ${antiga.aviso}`);
  assert(antiga.aviso?.includes("v2.0.0"), `aviso sem a versão de destino: ${antiga.aviso}`);

  const atual = resolverVersaoDeContrato(contratoFicticio, "2.0.0");
  assert(!versaoFoiRecusada(atual));
  assertEquals(atual.aviso, undefined, "versão atual não pode vir com aviso de descontinuada");
});

Deno.test("versaoPedidaNoRequest lê o cabeçalho combinado", () => {
  const comVersao = new Request("https://exemplo.test/f", {
    method: "POST",
    headers: { [CABECALHO_VERSAO_DE_CONTRATO]: "2.0.0" },
  });
  assertEquals(versaoPedidaNoRequest(comVersao), "2.0.0");

  const semVersao = new Request("https://exemplo.test/f", { method: "POST" });
  assertEquals(versaoPedidaNoRequest(semVersao), null);
});
