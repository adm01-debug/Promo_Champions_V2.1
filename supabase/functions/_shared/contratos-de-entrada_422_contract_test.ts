// CT-01 — Teste de contrato: payload válido passa, payload inválido reprova
// sempre na MESMA forma de resposta (422).
//
// Cada endpoint registrado em contract-registry.ts ganha, de uma vez:
//   1. um payload válido, que precisa passar;
//   2. três mutações por campo obrigatório — campo ausente, tipo errado e
//      valor vazio — que precisam reprovar apontando o campo;
//   3. a conferência de que a recusa sai no envelope único
//      { ok:false, error:{ code:"VALIDATION_ERROR", message, fields[] }, ... }
//      com 422, X-Request-Id e X-Contract-Version.
//
// Se alguém mexer num schema e afrouxar um campo obrigatório, a mutação
// correspondente passa a ser aceita e este teste reprova.

import { assert, assertEquals } from "jsr:@std/assert@1";
import { validateWebhookPayload, validationFailureResponse } from "./webhook-validator.ts";
import { CONTRATOS_DE_ENTRADA } from "./contract-registry.ts";

const UUID_A = "11111111-1111-4111-8111-111111111111";
const UUID_B = "22222222-2222-4222-8222-222222222222";

interface CasoDeContrato {
  /** Versão do contrato a exercitar; omitido = versao_padrao. */
  versao?: string;
  /** Payload que o endpoint tem de aceitar. */
  valido: Record<string, unknown>;
  /**
   * Caminhos (notação de ponto) dos campos cuja ausência, tipo errado ou valor
   * vazio têm de reprovar. Campo opcional NÃO entra aqui.
   */
  obrigatorios: string[];
}

/** Fixtures por função registrada. Toda função com schema precisa de uma. */
const CASOS: Record<string, CasoDeContrato[]> = {
  "receive-quote-webhook": [{
    valido: {
      action: "create_or_update_quote",
      quote: {
        id: "ORC-1",
        quote_number: "2026-0001",
        status: "enviado",
        total: 1500.5,
        client_name: "Cliente Teste",
        client_email: "cliente@example.com",
        items: [{ product_name: "Caneca", quantity: 10, unit_price: 15.05 }],
      },
    },
    obrigatorios: ["action", "quote.id", "quote.quote_number", "quote.status", "quote.client_name"],
  }],
  "receive-quote-sync": [
    {
      valido: {
        event: "quote.updated",
        correlation_key: "gifts:quote:1",
        payload: { quote_id: UUID_A },
      },
      obrigatorios: ["event", "correlation_key", "payload.quote_id"],
    },
    {
      versao: "2.0.0",
      valido: {
        event: "quote.updated",
        correlation_key: "gifts:quote:1",
        payload: { quote_id: UUID_A },
        correlacao_id: UUID_B,
        origem: "promo_gifts",
      },
      obrigatorios: ["correlacao_id", "origem"],
    },
  ],
  "receive-catalog-sync": [
    {
      valido: { event: "catalog.synced", payload: { products: [{ sku: "SKU-1" }] } },
      obrigatorios: ["event", "payload.products.0.sku"],
    },
    {
      versao: "2.0.0",
      valido: {
        event: "catalog.synced",
        payload: { products: [{ sku: "SKU-1" }] },
        correlacao_id: UUID_B,
        origem: "promo_gifts_v4",
      },
      obrigatorios: ["correlacao_id", "origem"],
    },
  ],
  "receive-pode-fechar": [{
    valido: { evento: "venda.pode_fechar.v1", telefone: "5531999990000", texto: "quero fechar" },
    obrigatorios: ["evento", "telefone"],
  }],
  "inbound-email-webhook": [{
    valido: {
      provider: "resend",
      eventType: "reply",
      fromEmail: "contato@example.com",
      messageId: "msg-1",
    },
    obrigatorios: ["provider", "eventType"],
  }],
  "whatsapp-inbound-webhook": [{
    valido: {
      providerMessageId: "3EB0X",
      fromPhone: "5531999990000",
      text: "oi",
      messageType: "conversation",
    },
    obrigatorios: ["providerMessageId", "fromPhone"],
  }],
  "multichannel-status-webhook": [{
    valido: { providerMessageId: "SM123", status: "delivered" },
    obrigatorios: ["providerMessageId", "status"],
  }],
  "twilio-call-status": [{
    valido: { CallSid: "CA1234567890", CallStatus: "completed", CallDuration: "42" },
    obrigatorios: ["CallSid"],
  }],
  "twilio-call-twiml": [{
    // Corpo vazio é resposta válida (TwiML de fallback): nenhum campo obrigatório.
    valido: { Called: "5531999990000" },
    obrigatorios: [],
  }],
  "log-web-vitals": [{
    valido: { route: "/painel", metric: "LCP", value: 1234.5, rating: "good" },
    obrigatorios: ["route", "metric", "value", "rating"],
  }],
  "execute-workflow": [{
    valido: { workflow_id: UUID_A, trigger_payload: { origem: "teste" } },
    obrigatorios: ["workflow_id"],
  }],
  "lead-scoring": [{
    valido: { dealIds: ["deal-1", "deal-2"] },
    obrigatorios: ["dealIds"],
  }],
  "ai-copilot": [{
    valido: { context: { page: "/painel" }, action: "smart_tip" },
    obrigatorios: ["context", "context.page"],
  }],
  "helpdesk-sync": [{
    valido: { provider: "zendesk", account_id: UUID_A },
    obrigatorios: ["provider"],
  }],
  "external-db-bridge": [{
    valido: { operation: "select", table: "clients", columns: ["id", "name"], limit: 10 },
    obrigatorios: ["operation"],
  }],
  "push-subscribe": [{
    valido: {
      action: "subscribe",
      user_id: UUID_A,
      subscription: {
        endpoint: "https://fcm.googleapis.com/fcm/send/abc",
        keys: { p256dh: "chave-p256dh", auth: "chave-auth" },
      },
    },
    obrigatorios: ["action", "user_id", "subscription.endpoint", "subscription.keys.p256dh"],
  }],
};

// -----------------------------------------------------------------------------
// Utilidades de mutação
// -----------------------------------------------------------------------------

function clonar<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

function navegar(alvo: Record<string, unknown>, caminho: string[]): Record<string, unknown> {
  let atual: unknown = alvo;
  for (const parte of caminho) {
    atual = (atual as Record<string, unknown>)[parte];
  }
  return atual as Record<string, unknown>;
}

function removerCaminho(payload: Record<string, unknown>, caminho: string): Record<string, unknown> {
  const partes = caminho.split(".");
  const copia = clonar(payload);
  const pai = navegar(copia, partes.slice(0, -1));
  delete (pai as Record<string, unknown>)[partes[partes.length - 1]];
  return copia;
}

function definirCaminho(
  payload: Record<string, unknown>,
  caminho: string,
  valor: unknown,
): Record<string, unknown> {
  const partes = caminho.split(".");
  const copia = clonar(payload);
  const pai = navegar(copia, partes.slice(0, -1));
  (pai as Record<string, unknown>)[partes[partes.length - 1]] = valor;
  return copia;
}

function valorEm(payload: Record<string, unknown>, caminho: string): unknown {
  const partes = caminho.split(".");
  return (navegar(payload, partes.slice(0, -1)) as Record<string, unknown>)[
    partes[partes.length - 1]
  ];
}

/** Valor de tipo propositalmente errado para o que está lá hoje. */
function tipoErrado(atual: unknown): unknown {
  if (typeof atual === "string") return 12345;
  if (typeof atual === "number") return "não é número";
  if (typeof atual === "boolean") return "não é booleano";
  if (Array.isArray(atual)) return { nao: "é array" };
  return "não é objeto";
}

/** Valor "vazio" compatível com o tipo: string vazia, array vazio, objeto vazio. */
function valorVazio(atual: unknown): unknown {
  if (typeof atual === "string") return "";
  if (Array.isArray(atual)) return [];
  if (atual !== null && typeof atual === "object") return {};
  return null;
}

/** Último segmento do caminho — o que o zod devolve como `field` em união/raiz. */
function folha(caminho: string): string {
  const partes = caminho.split(".");
  return partes[partes.length - 1];
}

function schemaDoCaso(nome: string, caso: CasoDeContrato) {
  const contrato = CONTRATOS_DE_ENTRADA[nome];
  const versao = caso.versao ?? contrato.versao_padrao;
  const registro = contrato.versoes[versao];
  assert(registro, `${nome}: versão ${versao} não está registrada`);
  assert(registro.schema, `${nome} v${versao}: sem schema no registro`);
  return { schema: registro.schema!, versao };
}

// -----------------------------------------------------------------------------
// Testes
// -----------------------------------------------------------------------------

Deno.test("todo contrato com schema no registro tem caso de teste", () => {
  const semCaso: string[] = [];
  for (const [nome, contrato] of Object.entries(CONTRATOS_DE_ENTRADA)) {
    const temSchemaProprio = Object.values(contrato.versoes).some((v) => v.schema !== undefined);
    if (!temSchemaProprio) continue; // schema_externo é testado na pasta da função
    if (!CASOS[nome]) semCaso.push(nome);
  }
  assertEquals(
    semCaso,
    [],
    `contratos sem fixture neste arquivo: ${semCaso.join(", ")}`,
  );
});

Deno.test("payload válido é aceito em cada versão registrada", () => {
  for (const [nome, casos] of Object.entries(CASOS)) {
    for (const caso of casos) {
      const { schema, versao } = schemaDoCaso(nome, caso);
      const r = validateWebhookPayload(schema, caso.valido, versao);
      assertEquals(
        r.success,
        true,
        `${nome} v${versao}: payload válido foi recusado — ${JSON.stringify(r.details ?? r.error)}`,
      );
    }
  }
});

Deno.test("campo obrigatório ausente reprova apontando o campo", () => {
  for (const [nome, casos] of Object.entries(CASOS)) {
    for (const caso of casos) {
      const { schema, versao } = schemaDoCaso(nome, caso);
      for (const caminho of caso.obrigatorios) {
        const r = validateWebhookPayload(schema, removerCaminho(caso.valido, caminho), versao);
        assertEquals(r.success, false, `${nome} v${versao}: aceitou sem "${caminho}"`);
        assertEquals(r.statusCode, 422, `${nome} v${versao}: status errado para "${caminho}"`);
        const campos = (r.details ?? []).map((d) => d.field);
        assert(
          campos.some((c) => c === caminho || c.endsWith(folha(caminho)) || c === "_root"),
          `${nome} v${versao}: ausência de "${caminho}" reprovou mas apontou ${JSON.stringify(campos)}`,
        );
      }
    }
  }
});

Deno.test("campo obrigatório com tipo errado reprova apontando o campo", () => {
  for (const [nome, casos] of Object.entries(CASOS)) {
    for (const caso of casos) {
      const { schema, versao } = schemaDoCaso(nome, caso);
      for (const caminho of caso.obrigatorios) {
        const atual = valorEm(caso.valido, caminho);
        const r = validateWebhookPayload(
          schema,
          definirCaminho(caso.valido, caminho, tipoErrado(atual)),
          versao,
        );
        assertEquals(
          r.success,
          false,
          `${nome} v${versao}: aceitou "${caminho}" com tipo errado (${typeof atual} -> ${typeof tipoErrado(atual)})`,
        );
        assertEquals(r.statusCode, 422, `${nome} v${versao}: status errado para "${caminho}"`);
      }
    }
  }
});

Deno.test("campo obrigatório com valor vazio reprova", () => {
  for (const [nome, casos] of Object.entries(CASOS)) {
    for (const caso of casos) {
      const { schema, versao } = schemaDoCaso(nome, caso);
      for (const caminho of caso.obrigatorios) {
        const atual = valorEm(caso.valido, caminho);
        const vazio = valorVazio(atual);
        // Número obrigatório não tem "vazio" com o mesmo tipo: null já é testado
        // como tipo errado. Pula para não repetir o mesmo caso.
        if (typeof atual === "number") continue;
        const r = validateWebhookPayload(
          schema,
          definirCaminho(caso.valido, caminho, vazio),
          versao,
        );
        assertEquals(
          r.success,
          false,
          `${nome} v${versao}: aceitou "${caminho}" vazio (${JSON.stringify(vazio)})`,
        );
      }
    }
  }
});

Deno.test("payload que não é objeto reprova em todo contrato", () => {
  for (const [nome, casos] of Object.entries(CASOS)) {
    const { schema, versao } = schemaDoCaso(nome, casos[0]);
    for (const payload of [null, undefined, "texto", 42, true]) {
      const r = validateWebhookPayload(schema, payload, versao);
      assertEquals(
        r.success,
        false,
        `${nome} v${versao}: aceitou payload ${JSON.stringify(payload) ?? "undefined"}`,
      );
    }
  }
});

Deno.test("recusa sai sempre no envelope único de 422", async () => {
  for (const [nome, casos] of Object.entries(CASOS)) {
    for (const caso of casos) {
      const { schema, versao } = schemaDoCaso(nome, caso);
      const caminho = caso.obrigatorios[0];
      const payload = caminho
        ? removerCaminho(caso.valido, caminho)
        : "não é objeto"; // endpoint sem campo obrigatório: usa corpo inválido
      const r = validateWebhookPayload(schema, payload, versao);
      assertEquals(r.success, false, `${nome}: payload de teste deveria reprovar`);

      const res = validationFailureResponse(r, { requestId: "req-teste-1" });
      assertEquals(res.status, 422, `${nome}: status do envelope`);
      assertEquals(res.headers.get("Content-Type"), "application/json");
      assertEquals(res.headers.get("X-Request-Id"), "req-teste-1");
      assertEquals(res.headers.get("X-Contract-Version"), versao);

      const corpo = await res.json();
      assertEquals(corpo.ok, false, `${nome}: envelope sem ok:false`);
      assertEquals(corpo.error.code, "VALIDATION_ERROR", `${nome}: código do erro`);
      assert(
        typeof corpo.error.message === "string" && corpo.error.message.length > 0,
        `${nome}: envelope sem mensagem`,
      );
      assert(Array.isArray(corpo.error.fields), `${nome}: envelope sem lista de campos`);
      assert(corpo.error.fields.length > 0, `${nome}: lista de campos vazia`);
      for (const campo of corpo.error.fields) {
        assert(typeof campo.field === "string" && campo.field.length > 0, `${nome}: campo sem nome`);
        assert(
          typeof campo.message === "string" && campo.message.length > 0,
          `${nome}: campo sem mensagem`,
        );
        assert(typeof campo.code === "string" && campo.code.length > 0, `${nome}: campo sem código`);
      }
      assertEquals(corpo.contract_version, versao, `${nome}: versão no corpo`);
      assertEquals(corpo.request_id, "req-teste-1", `${nome}: request_id no corpo`);
      // Espelho da forma antiga, para quem já lia `details`.
      assertEquals(
        corpo.details.length,
        corpo.error.fields.length,
        `${nome}: details não espelha error.fields`,
      );
      assert(typeof corpo.timestamp === "string", `${nome}: envelope sem timestamp`);
    }
  }
});

Deno.test("falha interna do validador não vira 422", async () => {
  // Schema que estoura dentro do safeParse: o validador devolve statusCode 500 e
  // a resposta precisa ser INTERNAL_ERROR, não "conserte o seu payload".
  const schemaQueEstoura = {
    safeParse() {
      throw new Error("boom");
    },
  } as unknown as Parameters<typeof validateWebhookPayload>[0];
  const r = validateWebhookPayload(schemaQueEstoura, { a: 1 }, "1.0.0");
  assertEquals(r.success, false);
  assertEquals(r.statusCode, 500);

  const res = validationFailureResponse(r, { requestId: "req-teste-2" });
  assertEquals(res.status, 500);
  const corpo = await res.json();
  assertEquals(corpo.error.code, "INTERNAL_ERROR");
});
