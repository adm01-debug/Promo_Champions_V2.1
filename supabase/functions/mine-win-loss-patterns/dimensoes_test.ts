import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { aggregateDeDimensoes, rotuloUtil } from "./dimensoes.ts";

const base = {
  primary_reason: null,
  competitor: null,
  lost_stage: null,
  cycle_days: 10,
  amount: 100,
  segment: null,
};

Deno.test("rotuloUtil descarta vazio, rotulo generico e mojibake", () => {
  assertEquals(rotuloUtil("Não informado"), null);
  assertEquals(rotuloUtil("NÃ£o classificado"), null);
  assertEquals(rotuloUtil("  "), null);
  assertEquals(rotuloUtil(null), null);
  assertEquals(rotuloUtil("Preço"), "Preço");
});

Deno.test("agrega canal e segmento reais da venda, ignorando 'other'", () => {
  const rows = [
    { ...base, outcome: "won", category: "project", source: "inbound" },
    { ...base, outcome: "won", category: "project", source: "inbound" },
    { ...base, outcome: "lost", category: "project", source: "other" },
    { ...base, outcome: "lost", category: "brindes", source: "referral" },
  ];
  const patterns = aggregateDeDimensoes(rows);

  const canalInbound = patterns.find((p) => p.pattern_type === "canal_aquisicao" && p.label === "inbound");
  assertEquals(canalInbound?.frequency, 2);
  assertEquals(canalInbound?.win_rate, 100);
  assertEquals(canalInbound?.outcome, "won");

  const project = patterns.find((p) => p.pattern_type === "icp_match" && p.label === "project");
  assertEquals(project?.frequency, 3);
  assertEquals(project?.win_rate, 66.66666666666666);

  // Fonte 'other' nao vira canal.
  assertEquals(patterns.some((p) => p.label === "other"), false);
});

Deno.test("sem dimensao na venda nao gera padrao fantasma", () => {
  const patterns = aggregateDeDimensoes([
    { ...base, outcome: "won", category: null, source: null, segment: null },
  ]);
  assertEquals(patterns.length, 0);
});
