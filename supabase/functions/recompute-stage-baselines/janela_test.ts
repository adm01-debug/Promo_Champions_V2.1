import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { selecionaAmostra } from "./janela.ts";

const AGORA = new Date("2026-12-01T17:00:00Z").getTime();
const diasAtras = (d: number) =>
  new Date(AGORA - d * 86_400_000).toISOString();

Deno.test("usa a janela de 90 dias quando ela tem amostra", () => {
  const r = selecionaAmostra(
    [{ exited_at: diasAtras(10) }, { exited_at: diasAtras(200) }],
    AGORA,
  );
  assertEquals(r.janelaDias, 90);
  assertEquals(r.usadas.length, 1);
});

Deno.test("alarga a janela quando 90 dias está vazio (o bug medido em 01/12)", () => {
  // Transições que fecharam há 97 e 150 dias: a janela de 90 descarta as duas,
  // e com a tabela vazia o detect-stuck-deals deixava de alertar.
  const r = selecionaAmostra(
    [{ exited_at: diasAtras(97) }, { exited_at: diasAtras(150) }],
    AGORA,
  );
  assertEquals(r.janelaDias, 180);
  assertEquals(r.usadas.length, 2);
});

Deno.test("cai para o histórico inteiro quando nem 365 dias tem amostra", () => {
  const r = selecionaAmostra([{ exited_at: diasAtras(900) }], AGORA);
  assertEquals(r.janelaDias, null);
  assertEquals(r.usadas.length, 1);
});

Deno.test("descarta amostra sem exited_at utilizável", () => {
  const r = selecionaAmostra(
    [{ exited_at: null }, { exited_at: "nao-e-data" }],
    AGORA,
  );
  assertEquals(r.usadas.length, 0);
});

Deno.test("sem amostra nenhuma devolve lista vazia", () => {
  assertEquals(selecionaAmostra([], AGORA), { janelaDias: null, usadas: [] });
});
