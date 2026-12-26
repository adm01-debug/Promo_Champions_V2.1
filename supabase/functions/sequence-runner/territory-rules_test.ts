// FP-03: a aba Configurações → Regras de Follow-up gravava template por
// vendedor e confirmava com toast, mas o sequence-runner nunca lia a tabela —
// o envio usava sempre o template do passo. Estes testes fixam a precedência.
import {
  type FollowUpTerritoryRule,
  pickRuleTemplateId,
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
    territory: null,
    salesperson_id: null,
    whatsapp_template_id: null,
    priority: 0,
    created_at: null,
    ...parcial,
  };
}

const doVendedorA = regra({
  salesperson_id: VENDEDOR_A,
  whatsapp_template_id: "tpl-vendedor",
});
const doSudeste = regra({
  territory: "Sudeste",
  whatsapp_template_id: "tpl-sudeste",
});
const doVendedorNoSudeste = regra({
  territory: "Sudeste",
  salesperson_id: VENDEDOR_A,
  whatsapp_template_id: "tpl-vendedor-sudeste",
});

Deno.test("regra do vendedor vence o template do passo da sequência", () => {
  assertEquals(
    pickRuleTemplateId([doVendedorA], {
      ownerId: VENDEDOR_A,
      territory: null,
    }),
    "tpl-vendedor",
    "a regra do vendedor precisa ser selecionada",
  );
  assertEquals(
    resolveWhatsappTemplate("reativacao_sudeste", "passo_padrao"),
    "reativacao_sudeste",
    "o template da regra precede o do passo",
  );
});

Deno.test("sem regra para o vendedor, o template do passo continua valendo", () => {
  assertEquals(
    pickRuleTemplateId([doVendedorA], {
      ownerId: VENDEDOR_B,
      territory: null,
    }),
    null,
    "vendedor sem regra não pode herdar a regra de outro",
  );
  assertEquals(
    resolveWhatsappTemplate(null, "passo_padrao"),
    "passo_padrao",
    "sem regra o envio usa o template do passo",
  );
  assertEquals(
    resolveWhatsappTemplate(undefined, null),
    undefined,
    "sem regra e sem template no passo o envio segue como texto livre",
  );
});

Deno.test("regra de território com 'Todos' vale para qualquer vendedor daquele território", () => {
  assertEquals(
    pickRuleTemplateId([doSudeste], {
      ownerId: VENDEDOR_B,
      territory: " SUDESTE ",
    }),
    "tpl-sudeste",
    "o nome do território casa sem depender de caixa ou espaços",
  );
  for (const territory of ["Sul", null]) {
    assertEquals(
      pickRuleTemplateId([doSudeste], { ownerId: VENDEDOR_B, territory }),
      null,
      "contato de outro território, ou sem território, não segue a regra",
    );
  }
});

Deno.test("regra de vendedor e território exige os dois e é a mais específica", () => {
  const todas = [doSudeste, doVendedorNoSudeste, doVendedorA];
  assertEquals(
    pickRuleTemplateId(todas, { ownerId: VENDEDOR_A, territory: "Sudeste" }),
    "tpl-vendedor-sudeste",
    "vendedor+território vence vendedor e território isolados",
  );
  assertEquals(
    pickRuleTemplateId([doSudeste, doVendedorA], {
      ownerId: VENDEDOR_A,
      territory: "Sudeste",
    }),
    "tpl-vendedor",
    "a regra do vendedor vence a de território",
  );
  assertEquals(
    pickRuleTemplateId([doVendedorNoSudeste], {
      ownerId: VENDEDOR_A,
      territory: "Sul",
    }),
    null,
    "fora do território a regra combinada não vale",
  );
});

Deno.test("prioridade maior vence e o empate fica com a regra mais recente", () => {
  const envio = { ownerId: VENDEDOR_A, territory: null };
  assertEquals(
    pickRuleTemplateId([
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
    ], envio),
    "tpl-alta",
    "a maior prioridade precisa vencer independentemente da ordem das linhas",
  );

  assertEquals(
    pickRuleTemplateId([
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
    ], envio),
    "tpl-nova",
    "no empate de prioridade a regra mais recente vence",
  );
});

Deno.test("regra sem template, ou sem vendedor e território, não altera o envio", () => {
  assertEquals(
    pickRuleTemplateId([
      regra({ salesperson_id: VENDEDOR_A }),
      // Sobra de um vendedor apagado (FK SET NULL): não pode valer para todos.
      regra({ whatsapp_template_id: "tpl-orfa" }),
    ], { ownerId: VENDEDOR_A, territory: "Sudeste" }),
    null,
    "sem template ou sem alvo não há o que precedir",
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
    source.includes("id, client_name, client_id, territory_id") &&
      source.includes('.from("territories")'),
    "o runner precisa saber o território do negócio do contato",
  );
  assert(
    !source.includes('.in("salesperson_id", chunk)'),
    "filtrar por dono esconderia as regras 'Todos'",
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
