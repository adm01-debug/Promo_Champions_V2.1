import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { assuntoDaProposta, codigoDoOrcamento, REGEX_CODIGO_ORCAMENTO } from "./assunto.ts";

const ID = "3f2a9c1e-0000-4000-8000-000000000000";

Deno.test("assunto mantém o texto e acrescenta o código [ORC-<quote_number>]", () => {
  assertEquals(assuntoDaProposta("COT-2025-0012", ID), "Sua proposta COT-2025-0012 [ORC-COT-2025-0012]");
});

Deno.test("sem quote_number usa o começo do id (nunca 'null')", () => {
  assertEquals(assuntoDaProposta(null, ID), "Sua proposta [ORC-3f2a9c1e]");
  assertEquals(codigoDoOrcamento("  ", ID), "[ORC-3f2a9c1e]");
});

Deno.test("a resposta do cliente devolve o código pelo regex", () => {
  const resposta = "RE: RES: Sua proposta COT-2025-0012 [ORC-COT-2025-0012]";
  assertEquals(resposta.match(REGEX_CODIGO_ORCAMENTO)?.[1], "COT-2025-0012");
});
