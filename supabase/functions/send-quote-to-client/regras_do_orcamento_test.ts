// A edge não tem harness de runtime aqui (ver authz_test.ts): o contrato é travado
// na fonte. A regra em si é testada no banco (validade_e_pedido_minimo.sql).
import { assert } from "https://deno.land/std@0.224.0/assert/mod.ts";

Deno.test("validade e pedido mínimo são conferidos antes de qualquer envio", async () => {
  const fonte = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  const preparo = fonte.indexOf('"orcamento_preparar_envio"');
  const bloqueio = fonte.indexOf("regras?.bloqueado");
  const envio = fonte.indexOf('invoke("send-transactional-email"');
  assert(preparo > 0 && bloqueio > preparo && envio > bloqueio);
});
