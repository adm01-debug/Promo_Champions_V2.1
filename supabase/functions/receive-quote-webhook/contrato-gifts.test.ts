// Teste de contrato no sentido Gifts → Champions: o corpo abaixo foi gerado
// pelo buildChampionsQuote real do Promo Gifts
// (Promo_Gifts_V4/supabase/functions/quote-sync-promo-champions/index.ts) com
// gravação, item sem produto e frete FOB. O Gifts mantém a cópia fixada deste
// contrato em quote-sync-promo-champions/champions-contrato.ts; mudou o
// WebhookContracts.quoteSync → atualize lá também.
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { validateWebhookPayload, WebhookContracts } from "../_shared/webhook-validator.ts";
import { mapQuoteStatus, mapToPipelineStatus } from "./status-mapping.ts";
import { garantirVinculoVendedorGifts, normalizarEmail } from "./vendedor-gifts.ts";

const CORPO_DO_GIFTS = {
    "action": "create_or_update_quote",
    "source": "gifts-store",
    "timestamp": "2026-12-13T10:05:00.000Z",
    "quote": {
      "id": "11111111-2222-3333-4444-555555555555",
      "quote_number": "10008/26",
      "status": "sent",
      "total": 1314.5,
      "subtotal": 1234.5,
      "discount_amount": 0,
      "created_at": "2026-12-13T10:00:00.000Z",
      "client_id": "44444444-5555-6666-7777-888888888888",
      "singu_empresa_id": "44444444-5555-6666-7777-888888888888",
      "client_name": "ACME Ltda",
      "client_email": "compras@acme.com.br",
      "client_phone": null,
      "client_cnpj": "12.345.678/0001-90",
      "client_company": "ACME",
      "seller_id": "00000000-0000-0000-0000-000000000001",
      "notes": "Entrega em SP",
      "valid_until": "2026-12-31",
      "frete": 80,
      "items": [
        {
          "product_id": "22222222-3333-4444-5555-666666666666",
          "gifts_produto_id": "22222222-3333-4444-5555-666666666666",
          "gifts_item_id": "a1b2c3d4-0000-0000-0000-000000000001",
          "product_name": "Caneca 300ml",
          "product_sku": "CAN-300",
          "quantity": 100,
          "unit_price": 11,
          "subtotal": 1100,
          "color_name": "Branca",
          "personalizations": [
            {
              "gifts_tecnica_id": "33333333-4444-5555-6666-777777777777",
              "technique_id": "33333333-4444-5555-6666-777777777777",
              "technique_name": "Silk 1 cor",
              "location_name": "Frente",
              "colors_count": 1,
              "positions_count": 1,
              "personalized_quantity": 100
            }
          ]
        },
        {
          "gifts_item_id": "a1b2c3d4-0000-0000-0000-000000000002",
          "product_name": "Caneta metal",
          "quantity": 50,
          "unit_price": 2.69,
          "subtotal": 134.5,
          "personalizations": []
        },
        {
          "product_name": "Frete",
          "quantity": 1,
          "unit_price": 80,
          "subtotal": 80,
          "gifts_tipo": "frete",
          "personalizations": []
        }
      ],
      "seller_email": "vendedor@promobrindes.com.br"
    }
  };

Deno.test("contrato Gifts: corpo real do quote-sync-promo-champions passa no quoteSync", () => {
  const r = validateWebhookPayload(WebhookContracts.quoteSync, CORPO_DO_GIFTS, "1.3.0");
  assert(r.success, JSON.stringify(r.details));
  const q = r.data!.quote as Record<string, unknown>;
  assertEquals(q.id, CORPO_DO_GIFTS.quote.id);
  assertEquals(q.seller_id, CORPO_DO_GIFTS.quote.seller_id);
  assertEquals(q.seller_email, "vendedor@promobrindes.com.br", "seller_email não pode sumir na validação");
  const itens = q.items as Record<string, unknown>[];
  assertEquals(itens.length, 3);
  assertEquals(itens[0].gifts_item_id, CORPO_DO_GIFTS.quote.items[0].gifts_item_id, "passthrough mantém ids do Gifts");
  const soma = itens.reduce((s, i) => s + Number(i.subtotal ?? 0), 0);
  assertEquals(Math.round(soma * 100) / 100, q.total, "soma dos itens = total ([TOTAL_MISMATCH])");
});

Deno.test("contrato Gifts: item com quantidade ou subtotal inválido é recusado (D097)", () => {
  const casos: { rotulo: string; mexer: (item: Record<string, unknown>) => void }[] = [
    { rotulo: "quantity 0", mexer: (i) => { i.quantity = 0; } },
    { rotulo: "quantity negativa", mexer: (i) => { i.quantity = -5; } },
    { rotulo: "quantity 0.4 (arredonda para 0)", mexer: (i) => { i.quantity = 0.4; } },
    { rotulo: "subtotal negativo", mexer: (i) => { i.subtotal = -10; } },
  ];
  for (const caso of casos) {
    const corpo = structuredClone(CORPO_DO_GIFTS) as { quote: { items: Record<string, unknown>[] } };
    caso.mexer(corpo.quote.items[0]);
    const r = validateWebhookPayload(WebhookContracts.quoteSync, corpo, "1.3.0");
    assertEquals(r.success, false, `${caso.rotulo} deveria ser recusado`);
    assertEquals(
      r.details?.some((d) => d.field.startsWith("quote.items.0")),
      true,
      `${caso.rotulo}: detalhe deve citar o item`,
    );
  }
});

Deno.test("contrato Gifts: quantidade fracionária que arredonda para cima continua aceita", () => {
  const corpo = structuredClone(CORPO_DO_GIFTS) as { quote: { items: Record<string, unknown>[] } };
  corpo.quote.items[0].quantity = 1.4;
  assert(validateWebhookPayload(WebhookContracts.quoteSync, corpo, "1.3.0").success);
});

Deno.test("contrato Gifts: status enviado pelo Gifts vira orçamento enviado / proposta", () => {
  const interno = mapQuoteStatus(CORPO_DO_GIFTS.quote.status);
  assertEquals(interno, "sent");
  assertEquals(mapToPipelineStatus(interno!), "proposal");
});

Deno.test("contrato Gifts: sem seller_email (ou null) continua aceito", () => {
  const semEmail = structuredClone(CORPO_DO_GIFTS) as { quote: Record<string, unknown> };
  semEmail.quote.seller_email = null;
  assert(validateWebhookPayload(WebhookContracts.quoteSync, semEmail).success);
  delete semEmail.quote.seller_email;
  assert(validateWebhookPayload(WebhookContracts.quoteSync, semEmail).success);
});

// ── vínculo vendedor do Gifts → vendedor do CRM ──────────────────────
type Chamada = { tabela: string; op: string; args: unknown[] };

function clienteFalso(opts: {
  mapa?: { id: string } | null;
  vendedores?: { id: string; email: string | null }[];
  erroUpsert?: string;
}) {
  const chamadas: Chamada[] = [];
  const from = (tabela: string) => {
    const q: Record<string, unknown> = {};
    const reg = (op: string) => (...args: unknown[]) => {
      chamadas.push({ tabela, op, args });
      return q;
    };
    for (const op of ["select", "eq", "ilike"]) q[op] = reg(op);
    q.maybeSingle = async () => ({ data: opts.mapa ?? null, error: null });
    q.limit = async () => ({ data: opts.vendedores ?? [], error: null });
    q.upsert = async (...args: unknown[]) => {
      chamadas.push({ tabela, op: "upsert", args });
      return { error: opts.erroUpsert ? { message: opts.erroUpsert } : null };
    };
    return q;
  };
  return { cliente: { from }, chamadas };
}

const SELLER = CORPO_DO_GIFTS.quote.seller_id;

Deno.test("vínculo: cria external_seller_map gift_store pelo e-mail do vendedor ativo", async () => {
  const { cliente, chamadas } = clienteFalso({
    vendedores: [{ id: "sp-1", email: " Vendedor@PromoBrindes.com.br " }],
  });
  const r = await garantirVinculoVendedorGifts(cliente, SELLER, "VENDEDOR@promobrindes.com.br");
  assertEquals(r, "vinculado");
  const up = chamadas.find((c) => c.op === "upsert")!;
  assertEquals(up.tabela, "external_seller_map");
  assertEquals(up.args[0], {
    external_id: SELLER,
    external_source: "gift_store",
    salesperson_id: "sp-1",
    external_email: "vendedor@promobrindes.com.br",
  });
  assertEquals(chamadas.some((c) => c.tabela === "salespeople" && c.op === "eq" && c.args[0] === "is_active"), true);
});

Deno.test("vínculo: já existe (manual ou anterior) → não toca", async () => {
  const { cliente, chamadas } = clienteFalso({ mapa: { id: "m1" }, vendedores: [{ id: "sp-2", email: "vendedor@promobrindes.com.br" }] });
  assertEquals(await garantirVinculoVendedorGifts(cliente, SELLER, "vendedor@promobrindes.com.br"), "ja_vinculado");
  assertEquals(chamadas.some((c) => c.op === "upsert"), false);
});

Deno.test("vínculo: e-mail com _ não casa outro vendedor (curinga escapado + conferência exata)", async () => {
  const { cliente, chamadas } = clienteFalso({ vendedores: [{ id: "sp-3", email: "joaoXsilva@promobrindes.com.br" }] });
  assertEquals(await garantirVinculoVendedorGifts(cliente, SELLER, "joao_silva@promobrindes.com.br"), "vendedor_nao_encontrado");
  const ilike = chamadas.find((c) => c.op === "ilike")!;
  assertEquals(ilike.args[1], "joao\\_silva@promobrindes.com.br");
  assertEquals(chamadas.some((c) => c.op === "upsert"), false);
});

Deno.test("vínculo: sem seller_id ou sem e-mail válido → sem_dados, nada consultado", async () => {
  const { cliente, chamadas } = clienteFalso({});
  assertEquals(await garantirVinculoVendedorGifts(cliente, null, "a@b.com"), "sem_dados");
  assertEquals(await garantirVinculoVendedorGifts(cliente, SELLER, "nao-e-email"), "sem_dados");
  assertEquals(await garantirVinculoVendedorGifts(cliente, SELLER, null), "sem_dados");
  assertEquals(chamadas.length, 0);
});

Deno.test("vínculo: erro no banco não derruba o orçamento (devolve 'erro')", async () => {
  const { cliente } = clienteFalso({ vendedores: [{ id: "sp-1", email: "vendedor@promobrindes.com.br" }], erroUpsert: "boom" });
  assertEquals(await garantirVinculoVendedorGifts(cliente, SELLER, "vendedor@promobrindes.com.br"), "erro");
  assertEquals(normalizarEmail("  X@Y.COM "), "x@y.com");
});
