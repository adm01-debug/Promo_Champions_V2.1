import { assertEquals, assertMatch } from "https://deno.land/std@0.224.0/assert/mod.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.49.4";
import { validateWebhookPayload, WebhookContracts } from "../_shared/webhook-validator.ts";
import { aplicarCadenciaEscolhida, listarCadencias } from "./cadencia-escolhida.ts";

const ORCAMENTO = "11111111-2222-3333-4444-555555555555";
const ESCOLHIDA = "aaaaaaaa-0000-4000-8000-000000000001";
const PADRAO = "aaaaaaaa-0000-4000-8000-000000000002";

interface Cenario {
  cadencia?: unknown;
  orcamento?: { status: string; cadencia_id: string | null };
  matriculas?: { id: string; cadence_id: string; status: string }[];
  toquesFeitos?: unknown[];
  falhaNaMatricula?: boolean;
}

/** Banco de mentira: responde pela tabela e guarda, na ordem, o que foi gravado. */
function banco(c: Cenario) {
  const gravou: string[] = [];
  const leitura: Record<string, unknown> = {
    cadences: c.cadencia === undefined ? { id: ESCOLHIDA } : c.cadencia,
    quotes: c.orcamento ?? { status: "sent", cadencia_id: null },
    prospect_cadences: c.matriculas ?? [],
    cadence_tasks: c.toquesFeitos ?? [],
  };
  const from = (tabela: string) => {
    let resposta: unknown = { data: leitura[tabela], error: null };
    const q: Record<string, unknown> = {
      update: (valor: Record<string, unknown>) => {
        gravou.push(`${tabela}:${valor.status ?? valor.cadencia_id}`);
        resposta = { error: null };
        return q;
      },
      then: (ok: (v: unknown) => unknown) => Promise.resolve(resposta).then(ok),
    };
    for (const passo of ["select", "eq", "is", "in", "neq", "like", "limit", "single", "maybeSingle"]) q[passo] = () => q;
    return q;
  };
  const rpc = (nome: string, args: { _cadence_id: string }) => {
    gravou.push(`${nome}:${args._cadence_id}`);
    return Promise.resolve({ error: c.falhaNaMatricula ? { message: "caiu" } : null });
  };
  return { gravou, supabase: { from, rpc } as unknown as SupabaseClient };
}
const aplicar = async (c: Cenario, escolhida = ESCOLHIDA) => {
  const { gravou, supabase } = banco(c);
  return { aviso: await aplicarCadenciaEscolhida(supabase, ORCAMENTO, escolhida), gravou };
};
const naPadrao = [{ id: "m1", cadence_id: PADRAO, status: "active" }];

Deno.test("rascunho: guarda a escolha e não matricula antes do envio", async () => {
  const r = await aplicar({ orcamento: { status: "draft", cadencia_id: null } });
  assertEquals(r, { aviso: null, gravou: [`quotes:${ESCOLHIDA}`, "tasks:cancelled"] });
});

Deno.test("chegou já enviado: entra na escolhida, só depois sai da padrão, e a tarefa de escolha fecha", async () => {
  const r = await aplicar({ matriculas: naPadrao });
  assertEquals(r, {
    aviso: null,
    gravou: [`quotes:${ESCOLHIDA}`, `enroll_quote_in_cadence:${ESCOLHIDA}`, "prospect_cadences:cancelled", "tasks:cancelled"],
  });
});

Deno.test("a escolhida é a própria padrão: nada é matriculado de novo", async () => {
  const r = await aplicar({ matriculas: [{ id: "m1", cadence_id: ESCOLHIDA, status: "active" }] });
  assertEquals(r, { aviso: null, gravou: [`quotes:${ESCOLHIDA}`, "tasks:cancelled"] });
});

Deno.test("reenvio com a mesma escolha não grava nada", async () => {
  assertEquals(await aplicar({ orcamento: { status: "sent", cadencia_id: ESCOLHIDA } }), { aviso: null, gravou: [] });
});

Deno.test("follow-up já começado, outra escolha já feita ou cadência fora de uso: avisa e não mexe", async () => {
  const recusas: [Cenario, RegExp, string?][] = [
    [{ matriculas: naPadrao, toquesFeitos: [{ id: "t1" }] }, /já começou/],
    [{ orcamento: { status: "sent", cadencia_id: PADRAO } }, /já saiu com outra cadência/],
    [{ cadencia: null }, /fora de uso/],
    [{ cadencia: { id: ESCOLHIDA, cadence_type: "prospecting" } }, /não é de orçamento/],
    [{}, /não é um id/, "qualquer-coisa"],
  ];
  for (const [cenario, texto, escolhida] of recusas) {
    const r = await aplicar(cenario, escolhida);
    assertMatch(r.aviso ?? "", texto);
    assertEquals(r.gravou, []);
  }
});

Deno.test("follow-up encerrado não reabre", async () => {
  const r = await aplicar({ matriculas: [{ id: "m1", cadence_id: PADRAO, status: "completed" }] });
  assertEquals(r.gravou, [`quotes:${ESCOLHIDA}`, "tasks:cancelled"]);
});

Deno.test("matrícula falhou: a padrão continua valendo e o Gifts recebe aviso, não erro", async () => {
  const r = await aplicar({ matriculas: naPadrao, falhaNaMatricula: true });
  assertMatch(r.aviso ?? "", /não foi aplicada/);
  assertEquals(r.gravou.includes("prospect_cadences:cancelled"), false);
});

Deno.test("lista só cadência de orçamento, e falha do banco é 500 sem detalhe", async () => {
  const com = (resposta: unknown) => listarCadencias({ rpc: () => Promise.resolve(resposta) } as unknown as SupabaseClient);
  const r = await com({ data: [{ nome: "A", tipo: "quote_followup" }, { nome: "B", tipo: "prospecting" }, { nome: "C", tipo: null }], error: null });
  assertEquals(r.corpo, { success: true, cadencias: [{ nome: "A", tipo: "quote_followup" }, { nome: "C", tipo: null }] });
  assertEquals(await com({ data: null, error: { message: "segredo" } }), { status: 500, corpo: { error: "internal" } });
});

Deno.test("o contrato leva o campo até a função e aceita orçamento sem ele", () => {
  const le = (extra: Record<string, unknown>) =>
    validateWebhookPayload(WebhookContracts.quoteSync, {
      action: "create_or_update_quote",
      quote: {
        id: "q1", quote_number: "1", client_name: "Empresa", client_email: "a@empresa.com.br", status: "sent", total: 10,
        items: [{ product_name: "Caneca", quantity: 1, unit_price: 10 }], ...extra,
      },
    }, "1.3.0");
  const lido = le({ champions_cadencia_id: ESCOLHIDA });
  assertEquals((lido.data as { quote: Record<string, unknown> }).quote.champions_cadencia_id, ESCOLHIDA);
  assertEquals([le({}).success, le({ champions_cadencia_id: null }).success], [true, true]);
});
