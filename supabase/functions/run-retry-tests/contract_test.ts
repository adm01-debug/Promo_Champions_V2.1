import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { validateWebhookPayload, WebhookContracts } from "../_shared/webhook-validator.ts";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

// Estes testes conferem o registro que RODA. `stress-test-contracts/index.ts:75`
// busca o contrato pelo nome dentro de `WebhookContracts`, então um contrato que
// mora fora deste objeto não é alcançável em produção nem fuzzável — era o caso
// de `aiAnalysis`, que vivia num segundo registro (`_shared/contracts.ts`).

// ─────────────────── Registro único ───────────────────

Deno.test("Contrato: o registro vivo tem os três contratos de integração", () => {
  // Se algum cair fora deste objeto, `stress-test-contracts` devolve
  // 'Contract not found' (index.ts:77) e o contrato deixa de ser testável.
  for (const nome of ["crmEvent", "leadUpdate", "aiAnalysis"] as const) {
    assert(WebhookContracts[nome], `contrato ausente do registro vivo: ${nome}`);
  }
});

// ─────────────────── CRM Event ───────────────────

Deno.test("Contract: CRMEvent - valid payload", () => {
  const payload = {
    event_id: VALID_UUID,
    timestamp: new Date().toISOString(),
    source: "salesforce",
    payload: { deal_id: 123 }
  };
  const result = validateWebhookPayload(WebhookContracts.crmEvent, payload);
  assertEquals(result.success, true);
  assertEquals(result.statusCode, 200);
});

Deno.test("Contract: CRMEvent - invalid UUID", () => {
  const payload = {
    event_id: "not-a-uuid",
    timestamp: new Date().toISOString(),
    source: "salesforce",
    payload: {}
  };
  const result = validateWebhookPayload(WebhookContracts.crmEvent, payload);
  assertEquals(result.success, false);
  assertEquals(result.statusCode, 422);
  assert(result.details?.some((detail) => detail.field === "event_id"));
});

Deno.test("Contract: CRMEvent - invalid source enum", () => {
  const payload = {
    event_id: VALID_UUID,
    timestamp: new Date().toISOString(),
    source: "invalid_source",
    payload: {}
  };
  const result = validateWebhookPayload(WebhookContracts.crmEvent, payload);
  assertEquals(result.success, false);
  assertEquals(result.statusCode, 422);
  assert(result.details?.some((detail) => detail.field === "source"));
});

// ─────────────────── Lead Update ───────────────────

Deno.test("Contract: LeadUpdate - valid", () => {
  const result = validateWebhookPayload(WebhookContracts.leadUpdate, {
    lead_id: "L123",
    score: 85,
    status: "hot"
  });
  assertEquals(result.success, true);
});

Deno.test("Contract: LeadUpdate - invalid score range", () => {
  const result = validateWebhookPayload(WebhookContracts.leadUpdate, {
    lead_id: "L123",
    status: "hot",
    score: 150 // fora da faixa 0-100
  });
  assertEquals(result.success, false);
  assertEquals(result.statusCode, 422);
  // Aponta o campo: prova que a faixa 0-100 sobreviveu à consolidação, em vez de
  // o teste passar por qualquer outro motivo.
  assert(result.details?.some((detail) => detail.field === "score"));
});

// ─────────────────── AI Analysis ───────────────────

Deno.test("Contract: AIAnalysis - valid", () => {
  const result = validateWebhookPayload(WebhookContracts.aiAnalysis, {
    entity_id: "E1",
    entity_type: "deal",
    analysis_type: "sentiment"
  });
  assertEquals(result.success, true);
});

Deno.test("Contract: AIAnalysis - invalid entity_type", () => {
  const result = validateWebhookPayload(WebhookContracts.aiAnalysis, {
    entity_id: "E1",
    entity_type: "unknown_entity",
    analysis_type: "test"
  });
  assertEquals(result.success, false);
  assertEquals(result.statusCode, 422);
  assert(result.details?.some((detail) => detail.field === "entity_type"));
});
