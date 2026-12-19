// FP-03: a aba Configurações → Regras de Follow-up gravava template por
// vendedor e confirmava com toast, mas o sequence-runner nunca lia a tabela —
// o envio usava sempre o template do passo. Estes testes fixam a precedência.
import {
  type FollowUpTerritoryRule,
  pickRuleTemplateIdByOwner,
  resolveWhatsappTemplate,
} from "./territory-rules.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEquals<T>(atual: T, esperado: T, message: string): void {
  if (atual !== esperado) {
    throw new Error(`${message} — esperado ${esperado}, obtido ${atual}`);
  }
}

const VENDEDOR_A = "11111111-1111-1111-1111-111111111111";
const VENDEDOR_B = "22222222-2222-2222-2222-222222222222";

function regra(
  parcial: Partial<FollowUpTerritoryRule>,
): FollowUpTerritoryRule {
  return {
    salesperson_id: null,
    whatsapp_template_id: null,
    priority: 0,
    created_at: null,
    ...parcial,
  };
}

Deno.test("regra do vendedor vence o template do passo da sequência", () => {
  const porVendedor = pickRuleTemplateIdByOwner([
    regra({ salesperson_id: VENDEDOR_A, whatsapp_template_id: "tpl-a" }),
  ]);

  assertEquals(
    porVendedor.get(VENDEDOR_A),
    "tpl-a",
    "a regra do vendedor precisa ser selecionada",
  );
  assertEquals(
    resolveWhatsappTemplate("reativacao_sudeste", "passo_padrao"),
    "reativacao_sudeste",
    "o template da regra precede o do passo",
  );
});

Deno.test("sem regra para o vendedor, o template do passo continua valendo", () => {
  const porVendedor = pickRuleTemplateIdByOwner([
    regra({ salesperson_id: VENDEDOR_B, whatsapp_template_id: "tpl-b" }),
  ]);

  assertEquals(
    porVendedor.get(VENDEDOR_A),
    undefined,
    "vendedor sem regra não pode herdar a regra de outro",
  );
  assertEquals(
    resolveWhatsappTemplate(porVendedor.get(VENDEDOR_A), "passo_padrao"),
    "passo_padrao",
    "sem regra o envio usa o template do passo",
  );
  assertEquals(
    resolveWhatsappTemplate(undefined, null),
    undefined,
    "sem regra e sem template no passo o envio segue como texto livre",
  );
});

Deno.test("prioridade maior vence e o empate fica com a regra mais recente", () => {
  const porPrioridade = pickRuleTemplateIdByOwner([
    regra({
      salesperson_id: VENDEDOR_A,
      whatsapp_template_id: "tpl-baixa",
      priority: 1,
    }),
    regra({
      salesperson_id: VENDEDOR_A,
      whatsapp_template_id: "tpl-alta",
      priority: 9,
    }),
  ]);
  assertEquals(
    porPrioridade.get(VENDEDOR_A),
    "tpl-alta",
    "a maior prioridade precisa vencer independentemente da ordem das linhas",
  );

  const porData = pickRuleTemplateIdByOwner([
    regra({
      salesperson_id: VENDEDOR_A,
      whatsapp_template_id: "tpl-antiga",
      priority: 5,
      created_at: "2026-01-01T00:00:00.000Z",
    }),
    regra({
      salesperson_id: VENDEDOR_A,
      whatsapp_template_id: "tpl-nova",
      priority: 5,
      created_at: "2026-06-01T00:00:00.000Z",
    }),
  ]);
  assertEquals(
    porData.get(VENDEDOR_A),
    "tpl-nova",
    "no empate de prioridade a regra mais recente vence",
  );
});

Deno.test("regra sem template ou só de território não altera o envio", () => {
  const porVendedor = pickRuleTemplateIdByOwner([
    regra({ salesperson_id: VENDEDOR_A, whatsapp_template_id: null }),
    // Regra só de território: salesperson_id nulo, sem nada no schema que
    // carregue o território do contato para casar.
    regra({ salesperson_id: null, whatsapp_template_id: "tpl-sudeste" }),
  ]);

  assertEquals(
    porVendedor.size,
    0,
    "sem vendedor ou sem template não há o que precedir",
  );
});

Deno.test("o runner consulta a regra antes de montar o envio de WhatsApp", async () => {
  const source = await Deno.readTextFile(
    new URL("./index.ts", import.meta.url),
  );

  assert(
    source.includes('.from("follow_up_territory_rules")'),
    "o runner precisa ler as regras de follow-up",
  );
  assert(
    source.includes("resolveWhatsappTemplate("),
    "o envio de WhatsApp precisa passar pela precedência da regra",
  );
  assert(
    !/templateId:\s*nextStep\.whatsapp_template_id\s*\?\?\s*undefined/.test(
      source,
    ),
    "o template do passo não pode mais ser usado sem consultar a regra",
  );
});
