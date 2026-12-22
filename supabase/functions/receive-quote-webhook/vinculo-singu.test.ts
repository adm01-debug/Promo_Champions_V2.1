import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { vinculoSinguDoOrcamento } from "./vinculo-singu.ts";
import { WebhookContracts } from "../_shared/webhook-validator.ts";

Deno.test("vínculo Singu: grava só o que veio", () => {
  assertEquals(vinculoSinguDoOrcamento({}), null);
  assertEquals(vinculoSinguDoOrcamento({ singu_empresa_id: "  " }), null);
  assertEquals(vinculoSinguDoOrcamento({ singu_empresa_id: "e1" }), { singu_empresa_id: "e1" });
  assertEquals(
    vinculoSinguDoOrcamento({ singu_empresa_id: " e1 ", singu_contato_id: "c1" }),
    { singu_empresa_id: "e1", singu_contato_id: "c1" },
  );
});

Deno.test("quoteSync não descarta mais os ids do Singu", () => {
  const r = WebhookContracts.quoteSync.parse({
    action: "create_or_update_quote",
    quote: {
      id: "q1", quote_number: "1/26", status: "sent", total: 10,
      client_name: "ACME", client_email: "a@acme.com.br",
      singu_empresa_id: "e1", singu_contato_id: "c1",
      items: [{ product_name: "Caneca", quantity: 1, unit_price: 10 }],
    },
  });
  assertEquals(r.quote.singu_empresa_id, "e1");
  assertEquals(r.quote.singu_contato_id, "c1");
});
