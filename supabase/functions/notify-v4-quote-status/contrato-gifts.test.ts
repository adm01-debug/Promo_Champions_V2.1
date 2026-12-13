import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.224.0/assert/mod.ts";
import { z } from "npm:zod@3";
import { GIFTS_EVENT_TYPES, montarCallbackGifts } from "./contrato-gifts.ts";

// ── Contrato do receptor (cópia) ────────────────────────────────────────────
// Fonte: Promo_Gifts_V4, supabase/functions/receive-crm-callback/index.ts:52-82
// (origin/main 404a59d374, 13/12/2026). O Gifts usa npm:zod@3.23.8; aqui é
// npm:zod@3 (3.25.x pelo deno.lock) — mesma API v3 para uuid/datetime/enum.
// Se o Gifts mudar o CallbackSchema, este teste tem de ser atualizado junto.
const ALLOWED_EVENT_TYPES = [
  "approved",
  "rejected",
  "order_created",
  "sent_to_client",
  "expired",
] as const;
const CallbackSchema = z.object({
  external_quote_id: z.string().uuid(),
  crm_quote_id: z.string().uuid().optional(),
  event_type: z.enum(ALLOWED_EVENT_TYPES),
  status: z.string().optional(),
  occurred_at: z.string().datetime({ offset: true }),
  payload: z
    .object({
      order_id: z.string().uuid().optional(),
      order_number: z.string().max(64).optional(),
      rejection_reason: z.string().max(2000).optional(),
      approved_by: z.string().max(255).optional(),
      total_value: z.number().finite().optional(),
    })
    .catchall(z.any())
    .default({}),
});
// ────────────────────────────────────────────────────────────────────────────

const GIFTS_QUOTE = "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b";
const CHAMPIONS_QUOTE = "1b0beb23-9ac0-462e-b078-03d632eefce8";
const ORDER = "7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d";
// Formato que o Postgres grava no jsonb para timestamptz.
const UPDATED_AT = "2026-12-13T18:46:00.098104+00:00";

function linha(status: string, extra: Record<string, unknown> = {}) {
  return {
    external_quote_id: GIFTS_QUOTE,
    event_type: "quote_status_changed",
    payload: {
      external_quote_id: GIFTS_QUOTE,
      quote_id: CHAMPIONS_QUOTE,
      new_status: status,
      quote_number: "ORC-0001",
      total: 1234.5,
      updated_at: UPDATED_AT,
      occurred_at: UPDATED_AT,
      ...extra,
    },
  };
}

Deno.test("lista de eventos é a mesma do receptor do Gifts", () => {
  assertEquals([...GIFTS_EVENT_TYPES], [...ALLOWED_EVENT_TYPES]);
});

const CASOS: Array<[string, string]> = [
  ["approved", "approved"],
  ["accepted", "approved"],
  ["won", "approved"],
  ["rejected", "rejected"],
  ["expired", "expired"],
  ["sent", "sent_to_client"],
  ["converted", "order_created"],
];

for (const [status, evento] of CASOS) {
  Deno.test(`status ${status} -> ${evento}, corpo aceito pelo CallbackSchema do Gifts`, () => {
    const r = montarCallbackGifts(linha(status));
    assert(r.ok, `deveria montar: ${JSON.stringify(r)}`);
    assertEquals(r.corpo.event_type, evento);
    assertEquals(r.corpo.status, status);
    const v = CallbackSchema.safeParse(r.corpo);
    assert(v.success, JSON.stringify(v.success ? null : v.error.flatten()));
  });
}

Deno.test("campos: external/crm id, occurred_at ISO com fuso e total_value", () => {
  const r = montarCallbackGifts(linha("approved"));
  assert(r.ok);
  assertEquals(r.corpo.external_quote_id, GIFTS_QUOTE);
  assertEquals(r.corpo.crm_quote_id, CHAMPIONS_QUOTE);
  assertEquals(r.corpo.occurred_at, "2026-12-13T18:46:00.098Z");
  assertEquals(r.corpo.payload.total_value, 1234.5);
});

Deno.test("occurred_at é estável entre reenvios (chave de idempotência do Gifts)", () => {
  const a = montarCallbackGifts(linha("approved"));
  const b = montarCallbackGifts(linha("approved"));
  assert(a.ok && b.ok);
  assertEquals(a.corpo.occurred_at, b.corpo.occurred_at);
});

Deno.test("linha antiga da fila (sem occurred_at) usa updated_at", () => {
  const l = linha("rejected");
  delete (l.payload as Record<string, unknown>).occurred_at;
  const r = montarCallbackGifts(l);
  assert(r.ok);
  assertEquals(r.corpo.occurred_at, "2026-12-13T18:46:00.098Z");
  assert(CallbackSchema.safeParse(r.corpo).success);
});

Deno.test("pedido criado leva order_id e order_number", () => {
  const r = montarCallbackGifts(
    linha("converted", {
      order_id: ORDER,
      order_number: "ORC-20261213-00000042",
    }),
  );
  assert(r.ok);
  assertEquals(r.corpo.payload.order_id, ORDER);
  assertEquals(r.corpo.payload.order_number, "ORC-20261213-00000042");
  assert(CallbackSchema.safeParse(r.corpo).success);
});

Deno.test("recusa leva rejection_reason, cortado em 2000 caracteres", () => {
  const r = montarCallbackGifts(
    linha("rejected", { rejection_reason: "x".repeat(2500) }),
  );
  assert(r.ok);
  assertEquals(r.corpo.payload.rejection_reason?.length, 2000);
  assert(CallbackSchema.safeParse(r.corpo).success);
});

Deno.test("approved_by vai quando existir, cortado em 255", () => {
  const r = montarCallbackGifts(
    linha("approved", { approved_by: "a".repeat(300) }),
  );
  assert(r.ok);
  assertEquals(r.corpo.payload.approved_by?.length, 255);
  assert(CallbackSchema.safeParse(r.corpo).success);
});

Deno.test("total em texto (numeric serializado) vira número; total ausente não vai", () => {
  const r1 = montarCallbackGifts(linha("approved", { total: "99.90" }));
  assert(r1.ok);
  assertEquals(r1.corpo.payload.total_value, 99.9);
  const l = linha("approved");
  delete (l.payload as Record<string, unknown>).total;
  const r2 = montarCallbackGifts(l);
  assert(r2.ok);
  assertEquals("total_value" in r2.corpo.payload, false);
});

Deno.test("order_id que não é uuid é descartado (o Gifts recusaria o corpo inteiro)", () => {
  const r = montarCallbackGifts(linha("converted", { order_id: "123" }));
  assert(r.ok);
  assertEquals("order_id" in r.corpo.payload, false);
  assert(CallbackSchema.safeParse(r.corpo).success);
});

Deno.test("event_type já no contrato (linha sintética) é respeitado", () => {
  const r = montarCallbackGifts({
    external_quote_id: GIFTS_QUOTE,
    event_type: "sent_to_client",
    payload: { occurred_at: UPDATED_AT },
  });
  assert(r.ok);
  assertEquals(r.corpo.event_type, "sent_to_client");
  assert(CallbackSchema.safeParse(r.corpo).success);
});

Deno.test("recusa definitiva: external_quote_id fora de uuid (caso real q-e2e-1783371393)", () => {
  const l = linha("approved");
  l.external_quote_id = "q-e2e-1783371393";
  const r = montarCallbackGifts(l);
  assertEquals(r, { ok: false, motivo: "external_quote_id_nao_e_uuid" });
});

Deno.test("recusa definitiva: status sem evento no Gifts (draft)", () => {
  const r = montarCallbackGifts(linha("draft"));
  assertEquals(r, { ok: false, motivo: "status_sem_evento_no_gifts:draft" });
});

Deno.test("recusa definitiva: sem data válida", () => {
  const l = linha("approved", { occurred_at: "ontem", updated_at: null });
  const r = montarCallbackGifts(l);
  assertEquals(r, { ok: false, motivo: "occurred_at_ausente_ou_invalido" });
});

Deno.test("payload cru antigo da fila é recusado pelo Gifts (prova do bug)", () => {
  const cru = linha("approved").payload;
  const v = CallbackSchema.safeParse(cru);
  assertEquals(v.success, false);
});
