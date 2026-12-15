// D085: com RESEND_API_KEY ausente, cada execucao de cada uma das 11
// functions virava um alerta critico no Slack. A repeticao passa a ser
// registrada sem reabrir o alerta dentro do cooldown.
import { assertEquals } from "jsr:@std/assert@1";
import { COOLDOWN_MS, deveAlertar } from "./resend-unavailable-alert.ts";

const AGORA = Date.UTC(2026, 11, 19, 12, 0, 0);

Deno.test("primeira ocorrencia sempre alerta", () => {
  assertEquals(deveAlertar(null, AGORA), true);
  assertEquals(deveAlertar(undefined, AGORA), true);
  assertEquals(deveAlertar("", AGORA), true);
});

Deno.test("dentro do cooldown nao repete o alerta", () => {
  const cincoMinAtras = new Date(AGORA - 5 * 60 * 1000).toISOString();
  assertEquals(deveAlertar(cincoMinAtras, AGORA), false);
  const quaseNoLimite = new Date(AGORA - COOLDOWN_MS + 1000).toISOString();
  assertEquals(deveAlertar(quaseNoLimite, AGORA), false);
});

Deno.test("passado o cooldown volta a alertar", () => {
  const exatamente = new Date(AGORA - COOLDOWN_MS).toISOString();
  assertEquals(deveAlertar(exatamente, AGORA), true);
  const ontem = new Date(AGORA - 24 * 60 * 60 * 1000).toISOString();
  assertEquals(deveAlertar(ontem, AGORA), true);
});

Deno.test("data corrompida nao silencia o alerta", () => {
  assertEquals(deveAlertar("nao-e-data", AGORA), true);
});