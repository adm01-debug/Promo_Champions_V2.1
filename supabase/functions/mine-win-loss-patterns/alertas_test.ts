import { criticosNovos } from "./alertas.ts";

function assertEquals(recebido: unknown, esperado: unknown) {
  if (JSON.stringify(recebido) !== JSON.stringify(esperado)) {
    throw new Error(`esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(recebido)}`);
  }
}

const p = (label: string, confidence: number, pattern_type = "win_factor") => ({
  pattern_type,
  label,
  confidence,
});

Deno.test("alerta só o que passou a ser crítico", () => {
  const anteriores = [p("preço", 90), p("prazo", 40)];
  const atuais = [p("preço", 95), p("prazo", 88), p("frete", 86), p("marca", 85)];
  assertEquals(criticosNovos(anteriores, atuais).map((x) => x.label), ["prazo", "frete"]);
});

Deno.test("mesmo rótulo em tipo diferente é outro padrão", () => {
  const novos = criticosNovos([p("preço", 90)], [p("preço", 90, "loss_factor")]);
  assertEquals(novos.length, 1);
});
