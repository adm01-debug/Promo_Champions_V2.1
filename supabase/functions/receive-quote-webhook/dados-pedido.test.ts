import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { validateWebhookPayload, WebhookContracts } from "../_shared/webhook-validator.ts";
import { dadosDoPedido, dataDoEvento } from "./dados-pedido.ts";

const ENTREGA = {
  logradouro: "Rua Exemplo", numero: "100", bairro: "Centro", cidade: "São Paulo", uf: "SP", cep: "01000-000",
};
const corpo = (quote: Record<string, unknown>) => ({
  action: "create_or_update_quote",
  quote: {
    id: "q1", quote_number: "10008/26", status: "sent", total: 10, client_name: "ACME",
    client_email: "compras@acme.com.br", items: [{ product_name: "Copo", quantity: 1, unit_price: 10 }],
    ...quote,
  },
});

Deno.test("dados do pedido: bloco completo atravessa a validação e vira quotes.dados_pedido", () => {
  const r = validateWebhookPayload(WebhookContracts.quoteSync, corpo({
    pedido: {
      tipo: "evento", data_evento: "2027-02-10", entregas: [ENTREGA],
      cliente: { razao_social: " ACME Ltda ", cnpj: "11.222.333/0001-81", inscricao_estadual: "ISENTO", email: "x@y" },
      pagamento: { condicao: "50% no pedido e saldo em 28 dias" },
    },
  }));
  assertEquals(r.success, true, JSON.stringify(r.details));
  assertEquals(dadosDoPedido(r.data!.quote as Parameters<typeof dadosDoPedido>[0]), {
    tipo: "evento",
    entregas: [ENTREGA],
    cliente: { razao_social: "ACME Ltda", cnpj: "11.222.333/0001-81", inscricao_estadual: "ISENTO" },
    pagamento: { condicao: "50% no pedido e saldo em 28 dias" },
  });
});

Deno.test("dados do pedido: orçamento de hoje, sem o bloco, aproveita empresa e CNPJ", () => {
  const r = validateWebhookPayload(
    WebhookContracts.quoteSync,
    corpo({ client_company: "ACME Ltda", client_cnpj: "11.222.333/0001-81" }),
  );
  assertEquals(dadosDoPedido(r.data!.quote as Parameters<typeof dadosDoPedido>[0]), {
    cliente: { razao_social: "ACME Ltda", cnpj: "11.222.333/0001-81" },
  });
});

Deno.test("dados do pedido: nada veio, nada muda", () => {
  assertEquals(dadosDoPedido({ pedido: null, client_company: " ", client_cnpj: null }), null);
  assertEquals(dadosDoPedido({ pedido: { entregas: [], cliente: {} } }), null);
});

Deno.test("dados do pedido: tipo fora da lista é recusado com o campo", () => {
  const r = validateWebhookPayload(WebhookContracts.quoteSync, corpo({ pedido: { tipo: "vip" } }));
  assertEquals(r.success, false);
  assertEquals(r.details?.some((d) => d.field === "quote.pedido.tipo"), true, JSON.stringify(r.details));
});

Deno.test("dados do pedido: data que não existe não derruba o orçamento nem o bloco", () => {
  for (const data_evento of ["2027-13-45", "2027-02-30", "10/02/2027", "amanhã"]) {
    const r = validateWebhookPayload(WebhookContracts.quoteSync, corpo({ pedido: { data_evento, entregas: [ENTREGA] } }));
    assertEquals(r.success, true, JSON.stringify(r.details));
    assertEquals(dataDoEvento(data_evento), undefined, data_evento);
    assertEquals(dadosDoPedido(r.data!.quote as Parameters<typeof dadosDoPedido>[0]), { entregas: [ENTREGA] });
  }
  assertEquals(dataDoEvento("2028-02-29"), "2028-02-29");
  assertEquals([dataDoEvento(null), dataDoEvento(" ")], [null, null]);
});
