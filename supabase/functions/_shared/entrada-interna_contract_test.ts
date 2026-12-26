// CT-03 — Contrato de entrada dos endpoints internos abertos.
//
// Cada caso abaixo foi escrito a partir do handler real (arquivo:linha na
// tabela), não da intenção: `valido` é um corpo que a UI ou o cron mandam
// hoje, e `obrigatorios` são os campos cuja ausência precisa reprovar.
//
// O que estes testes garantem, para os 13 endpoints:
//  - corpo ausente ou vazio continua passando (o cron não pode quebrar);
//  - campo ausente, tipo errado e valor vazio reprovam apontando o campo;
//  - corpo que não é objeto reprova;
//  - toda recusa sai no MESMO envelope 422.

import { assertEquals, assertExists } from "jsr:@std/assert@1";
import {
  EntradaAnalyzeStageConversion,
  EntradaAnalyzeWinLoss,
  EntradaAutoEnrollCadence,
  EntradaBehavioralAnalysis,
  EntradaBroadcastSaleNotification,
  EntradaCreateStagnantTasks,
  EntradaDetectWinlossAtRisk,
  EntradaEmailEngagementScorer,
  EntradaEngagementScoreRecompute,
  EntradaExtractCoachingActions,
  EntradaGenerateExecutiveBriefing,
  EntradaPredictiveIntelligence,
  EntradaSendAlertNotifications,
  lerEntradaInterna,
} from "./entrada-interna.ts";

const UUID = "11111111-2222-4333-8444-555555555555";
const TEXTO_LONGO = "a".repeat(120);

interface Caso {
  // deno-lint-ignore no-explicit-any
  schema: any;
  /** Corpo que o chamador de hoje manda. */
  valido: Record<string, unknown>;
  /** Campos cuja ausência precisa reprovar (vazio = corpo opcional). */
  obrigatorios: string[];
  /** Corpo vazio é aceito? Falso só onde há campo obrigatório. */
  aceitaVazio: boolean;
}

const CASOS: Record<string, Caso> = {
  "analyze-stage-conversion": {
    schema: EntradaAnalyzeStageConversion,
    valido: { days: 30, owner_id: UUID },
    obrigatorios: [],
    aceitaVazio: true,
  },
  "analyze-win-loss": {
    schema: EntradaAnalyzeWinLoss,
    valido: { mode: "explain", insight_id: UUID, title: "t", description: "d" },
    obrigatorios: ["insight_id"],
    aceitaVazio: true,
  },
  "auto-enroll-cadence": {
    schema: EntradaAutoEnrollCadence,
    valido: { sale_ids: [UUID], mode: "batch" },
    obrigatorios: [],
    aceitaVazio: true,
  },
  "create-stagnant-tasks": {
    schema: EntradaCreateStagnantTasks,
    valido: { action: "analyze", threshold_days: 21 },
    obrigatorios: [],
    aceitaVazio: true,
  },
  "detect-winloss-at-risk": {
    schema: EntradaDetectWinlossAtRisk,
    valido: { threshold: 55, limit: 10, force: true },
    obrigatorios: [],
    aceitaVazio: true,
  },
  "email-engagement-scorer": {
    schema: EntradaEmailEngagementScorer,
    valido: { sale_ids: [UUID], recompute_all: true },
    obrigatorios: [],
    aceitaVazio: true,
  },
  "engagement-score-recompute": {
    schema: EntradaEngagementScoreRecompute,
    valido: { ownerId: UUID },
    obrigatorios: [],
    aceitaVazio: true,
  },
  "generate-executive-briefing": {
    schema: EntradaGenerateExecutiveBriefing,
    valido: { auto: true, force: false },
    obrigatorios: [],
    aceitaVazio: true,
  },
  "predictive-intelligence": {
    schema: EntradaPredictiveIntelligence,
    valido: { horizon_days: 60, include_ai: false },
    obrigatorios: [],
    aceitaVazio: true,
  },
  "behavioral-analysis": {
    schema: EntradaBehavioralAnalysis,
    valido: {
      interactionId: "int-1",
      text: TEXTO_LONGO,
      contactName: "Fulano",
      channel: "whatsapp",
      dealId: UUID,
    },
    obrigatorios: ["text"],
    aceitaVazio: false,
  },
  "broadcast-sale-notification": {
    schema: EntradaBroadcastSaleNotification,
    valido: { sale_id: UUID },
    obrigatorios: ["sale_id"],
    aceitaVazio: false,
  },
  "extract-coaching-actions": {
    schema: EntradaExtractCoachingActions,
    valido: { recording_id: UUID },
    obrigatorios: ["recording_id"],
    aceitaVazio: false,
  },
  "send-alert-notifications": {
    schema: EntradaSendAlertNotifications,
    valido: { recipientEmail: "gestor@exemplo.com" },
    obrigatorios: [],
    aceitaVazio: true,
  },
};

function requisicao(corpo: unknown, cru?: string): Request {
  return new Request("https://exemplo.test/f", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: cru !== undefined ? cru : JSON.stringify(corpo),
  });
}

const OPCOES = { requestId: "req-ct03", corsHeaders: { "X-Teste": "1" } };

async function corpoDaRecusa(resposta: Response) {
  return await resposta.json() as {
    ok: boolean;
    error: {
      code: string;
      message: string;
      fields: { field: string; message: string; code?: string }[];
    };
    details: { field: string; message: string }[];
    request_id: string;
    timestamp: string;
  };
}

Deno.test("CT-03: corpo válido de hoje é aceito em todo endpoint", async () => {
  for (const [nome, caso] of Object.entries(CASOS)) {
    const r = await lerEntradaInterna(
      requisicao(caso.valido),
      caso.schema,
      OPCOES,
    );
    if (!r.ok) {
      const corpo = await corpoDaRecusa(r.resposta);
      throw new Error(
        `${nome}: payload válido foi recusado em ${
          corpo.error.fields.map((f) => f.field).join(", ")
        }`,
      );
    }
  }
});

Deno.test("CT-03: corpo ausente ou vazio não quebra o cron", async () => {
  for (const [nome, caso] of Object.entries(CASOS)) {
    for (const cru of ["", "   "]) {
      const r = await lerEntradaInterna(
        requisicao(undefined, cru),
        caso.schema,
        OPCOES,
      );
      assertEquals(
        r.ok,
        caso.aceitaVazio,
        `${nome}: corpo vazio devia ${
          caso.aceitaVazio ? "passar" : "reprovar"
        }`,
      );
    }
    // GET sem corpo também
    const semCorpo = new Request("https://exemplo.test/f", { method: "GET" });
    const r = await lerEntradaInterna(semCorpo, caso.schema, OPCOES);
    assertEquals(r.ok, caso.aceitaVazio, `${nome}: GET sem corpo`);
  }
});

Deno.test("CT-03: campo obrigatório ausente reprova apontando o campo", async () => {
  for (const [nome, caso] of Object.entries(CASOS)) {
    for (const campo of caso.obrigatorios) {
      const corpo = { ...caso.valido };
      delete corpo[campo];
      const r = await lerEntradaInterna(requisicao(corpo), caso.schema, OPCOES);
      assertEquals(r.ok, false, `${nome}: sem ${campo} devia reprovar`);
      if (r.ok) continue;
      const envelope = await corpoDaRecusa(r.resposta);
      const campos = envelope.error.fields.map((f) => f.field);
      assertEquals(
        campos.includes(campo),
        true,
        `${nome}: recusou sem apontar ${campo} (apontou ${campos.join(", ")})`,
      );
    }
  }
});

Deno.test("CT-03: tipo errado reprova apontando o campo", async () => {
  for (const [nome, caso] of Object.entries(CASOS)) {
    for (const campo of Object.keys(caso.valido)) {
      const atual = caso.valido[campo];
      // Troca por um tipo que o schema não aceita em nenhum dos campos usados.
      const errado = typeof atual === "number" || typeof atual === "boolean"
        ? "texto"
        : Array.isArray(atual)
        ? 42
        : { objeto: true };
      const r = await lerEntradaInterna(
        requisicao({ ...caso.valido, [campo]: errado }),
        caso.schema,
        OPCOES,
      );
      assertEquals(r.ok, false, `${nome}.${campo}: tipo errado devia reprovar`);
      if (r.ok) continue;
      const envelope = await corpoDaRecusa(r.resposta);
      const campos = envelope.error.fields.map((f) => f.field);
      assertEquals(
        campos.some((c) => c === campo || c.startsWith(`${campo}.`)),
        true,
        `${nome}.${campo}: recusou apontando ${campos.join(", ")}`,
      );
    }
  }
});

Deno.test("CT-03: valor vazio reprova onde o campo é obrigatório", async () => {
  for (const [nome, caso] of Object.entries(CASOS)) {
    for (const campo of caso.obrigatorios) {
      const r = await lerEntradaInterna(
        requisicao({ ...caso.valido, [campo]: "" }),
        caso.schema,
        OPCOES,
      );
      assertEquals(r.ok, false, `${nome}.${campo}: valor vazio devia reprovar`);
    }
  }
});

Deno.test("CT-03: corpo que não é objeto reprova em _root", async () => {
  for (const [nome, caso] of Object.entries(CASOS)) {
    for (const cru of ['["a"]', '"texto"', "42", "null"]) {
      const r = await lerEntradaInterna(
        requisicao(undefined, cru),
        caso.schema,
        OPCOES,
      );
      assertEquals(r.ok, false, `${nome}: ${cru} devia reprovar`);
      if (r.ok) continue;
      const envelope = await corpoDaRecusa(r.resposta);
      assertEquals(
        envelope.error.fields[0].field,
        "_root",
        `${nome}: ${cru} devia apontar _root`,
      );
    }
  }
});

Deno.test("CT-03: JSON malformado reprova como invalid_json, não como 500", async () => {
  const r = await lerEntradaInterna(
    requisicao(undefined, "{ isto nao e json"),
    EntradaPredictiveIntelligence,
    OPCOES,
  );
  assertEquals(r.ok, false);
  if (r.ok) return;
  assertEquals(r.resposta.status, 422);
  const envelope = await corpoDaRecusa(r.resposta);
  assertEquals(envelope.error.fields[0].code, "invalid_json");
});

Deno.test("CT-03: campo desconhecido reprova em vez de entrar calado", async () => {
  const r = await lerEntradaInterna(
    requisicao({ sale_id: UUID, amount: 999999 }),
    EntradaBroadcastSaleNotification,
    OPCOES,
  );
  assertEquals(r.ok, false, "amount vindo do chamador devia reprovar");
  if (r.ok) return;
  const envelope = await corpoDaRecusa(r.resposta);
  // `.strict()` do Zod reporta chave desconhecida na raiz, nomeando-a na
  // mensagem — o chamador fica sabendo qual campo sobrou.
  assertEquals(envelope.error.fields[0].field, "_root");
  assertEquals(
    envelope.error.fields[0].message.includes("amount"),
    true,
    `mensagem devia nomear amount, veio: ${envelope.error.fields[0].message}`,
  );
});

Deno.test("CT-03: toda recusa sai no mesmo envelope 422", async () => {
  for (const [nome, caso] of Object.entries(CASOS)) {
    const r = await lerEntradaInterna(
      requisicao(undefined, '["corpo errado"]'),
      caso.schema,
      OPCOES,
    );
    assertEquals(r.ok, false);
    if (r.ok) continue;
    const resposta = r.resposta;

    assertEquals(resposta.status, 422, `${nome}: status`);
    assertEquals(
      resposta.headers.get("Content-Type"),
      "application/json",
      `${nome}: Content-Type`,
    );
    assertEquals(
      resposta.headers.get("X-Request-Id"),
      "req-ct03",
      `${nome}: X-Request-Id`,
    );
    assertEquals(
      resposta.headers.get("X-Teste"),
      "1",
      `${nome}: cabeçalhos de CORS do handler`,
    );

    const envelope = await corpoDaRecusa(resposta);
    assertEquals(envelope.ok, false, `${nome}: ok`);
    assertEquals(
      envelope.error.code,
      "VALIDATION_ERROR",
      `${nome}: error.code`,
    );
    assertEquals(
      typeof envelope.error.message,
      "string",
      `${nome}: error.message`,
    );
    assertEquals(
      envelope.error.fields.length > 0,
      true,
      `${nome}: error.fields`,
    );
    assertEquals(envelope.request_id, "req-ct03", `${nome}: request_id`);
    assertExists(envelope.timestamp, `${nome}: timestamp`);
    // `details` espelha `error.fields` para quem já lia a forma antiga.
    assertEquals(
      envelope.details.map((d) => d.field),
      envelope.error.fields.map((f) => f.field),
      `${nome}: details espelha error.fields`,
    );
  }
});

Deno.test("CT-03: todo endpoint do censo recusa_422 tem caso aqui", async () => {
  const { VALIDACAO_FORA_DO_REGISTRO } = await import("./contract-registry.ts");
  const declarados = Object.entries(VALIDACAO_FORA_DO_REGISTRO)
    .filter(([, v]) => v.estado === "recusa_422")
    .map(([nome]) => nome)
    .sort();
  const comCaso = Object.keys(CASOS).sort();
  assertEquals(
    declarados,
    comCaso,
    "censo recusa_422 e casos deste teste precisam bater",
  );
});
