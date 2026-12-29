import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { validateWebhookPayload, WebhookContracts } from "../_shared/webhook-validator.ts";
import { confirmarItens } from "./confirmar-itens.ts";

const CORPO = {
  action: "confirm_quote_items",
  quote_id: "11111111-2222-3333-4444-555555555555",
  event_at: "2026-12-27T20:00:00.123456+00:00",
  itens: [{ gifts_item_id: "a1", valor_situacao: "confirmado" }],
};
function banco(resposta: { data?: unknown; error?: unknown }) {
  const chamadas: unknown[] = [];
  const rpc = (nome: string, args: unknown) => {
    chamadas.push([nome, args]);
    return Promise.resolve({ data: null, error: null, ...resposta });
  };
  return { chamadas, supabase: { rpc } as unknown as SupabaseClient };
}

Deno.test("confirma e diz quantos faltam e se o pedido nasceu", async () => {
  const { supabase, chamadas } = banco({ data: { resultado: "ok", quote_id: "q", itens_a_confirmar: 0, pedido_criado: true } });
  const r = await confirmarItens(supabase, CORPO);
  assertEquals([r.status, r.corpo], [200, { success: true, quote_id: "q", itens_a_confirmar: 0, pedido_criado: true }]);
  assertEquals(chamadas, [["orcamento_confirmar_itens", { p_external_quote_id: CORPO.quote_id, p_itens: CORPO.itens }]]);
});

Deno.test("preço, cortesia, outra situação ou campo a mais: 422, e o banco nem é chamado", async () => {
  const ruins = [
    { ...CORPO, itens: [{ ...CORPO.itens[0], unit_price: 9.9 }] },
    { ...CORPO, itens: [{ ...CORPO.itens[0], cortesia: true }] },
    { ...CORPO, itens: [{ ...CORPO.itens[0], valor_situacao: "a_confirmar" }] },
    { ...CORPO, itens: [] },
    { ...CORPO, total: 10 },
    { ...CORPO, event_at: undefined },
  ];
  for (const corpo of ruins) {
    const { supabase, chamadas } = banco({});
    assertEquals([(await confirmarItens(supabase, corpo)).status, chamadas.length], [422, 0]);
  }
});

Deno.test("orçamento que não chegou é 404, e falha do banco é 500 para o Gifts tentar de novo", async () => {
  assertEquals((await confirmarItens(banco({ data: { resultado: "orcamento_nao_encontrado" } }).supabase, CORPO)).status, 404);
  assertEquals((await confirmarItens(banco({ error: { message: "x" } }).supabase, CORPO)).status, 500);
});

const orcamento = (item: Record<string, unknown>) => ({
  action: "create_or_update_quote",
  quote: {
    id: "q1", quote_number: "1", client_name: "Empresa", client_email: "a@empresa.com.br", status: "sent", total: 10,
    items: [{ product_name: "Caneca", quantity: 10, ...item }],
  },
});
const le = (item: Record<string, unknown>) => validateWebhookPayload(WebhookContracts.quoteSync, orcamento(item), "1.3.0");

Deno.test("item sem preço entra como zero a confirmar, com o motivo", () => {
  const r = le({ unit_price: null, subtotal: null, valor_situacao: "a_confirmar", a_confirmar_motivo: "sem_valor", a_confirmar_texto: "em cotação" });
  const item = (r.data as { quote: { items: Record<string, unknown>[] } }).quote.items[0];
  assertEquals([r.success, item.unit_price, item.valor_situacao, item.a_confirmar_motivo], [true, 0, "a_confirmar", "sem_valor"]);
});

Deno.test("cortesia só com preço zero e motivo", () => {
  assertEquals(le({ unit_price: 0, cortesia: true, cortesia_motivo: "brinde do ano" }).success, true);
  assertEquals(le({ unit_price: 5, cortesia: true, cortesia_motivo: "brinde do ano" }).success, false);
  assertEquals(le({ unit_price: 0, cortesia: true }).success, false);
});
