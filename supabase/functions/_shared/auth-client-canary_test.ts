// SEC-08 - testes do canario. Rodam no tier unit do deno-test-suite (sem rede).
import {
  assertEquals,
  assertThrows,
} from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  canarioLigado,
  nomeDaFlag,
  usaClientDoUsuario,
} from "./auth-client-canary.ts";

Deno.test("nomeDaFlag: gera o nome do documento SEC-08", () => {
  assertEquals(nomeDaFlag("auto-enroll-cadence"), "USE_USER_CLIENT_AUTO_ENROLL_CADENCE");
  assertEquals(nomeDaFlag("enrich-lead"), "USE_USER_CLIENT_ENRICH_LEAD");
  assertEquals(nomeDaFlag("ranking-api"), "USE_USER_CLIENT_RANKING_API");
});

Deno.test("nomeDaFlag: tolera espaco, ponto e caixa alta", () => {
  assertEquals(nomeDaFlag("  Enrich-Lead  "), "USE_USER_CLIENT_ENRICH_LEAD");
  assertEquals(nomeDaFlag("deal.committee"), "USE_USER_CLIENT_DEAL_COMMITTEE");
  assertEquals(nomeDaFlag("fn__com__traco____"), "USE_USER_CLIENT_FN_COM_TRACO_");
});

Deno.test("nomeDaFlag: nome vazio e erro, nao flag generica", () => {
  assertThrows(() => nomeDaFlag(""));
  assertThrows(() => nomeDaFlag("   "));
});

Deno.test("canarioLigado: aceita as formas verdadeiras", () => {
  for (const v of ["1", "true", "TRUE", "on", "yes", " 1 ", "True "]) {
    assertEquals(canarioLigado(v), true, `esperava true para ${JSON.stringify(v)}`);
  }
});

Deno.test("canarioLigado: tudo o mais mantem desligado", () => {
  for (const v of ["", " ", "0", "false", "off", "no", "sim", "2", "enabled", "null"]) {
    assertEquals(canarioLigado(v), false, `esperava false para ${JSON.stringify(v)}`);
  }
});

Deno.test("canarioLigado: ausencia de flag desliga", () => {
  assertEquals(canarioLigado(undefined), false);
  assertEquals(canarioLigado(null), false);
});

Deno.test("usaClientDoUsuario: sem flag usa service_role", () => {
  assertEquals(usaClientDoUsuario("enrich-lead", {}), false);
});

Deno.test("usaClientDoUsuario: flag da propria funcao liga", () => {
  assertEquals(
    usaClientDoUsuario("enrich-lead", { USE_USER_CLIENT_ENRICH_LEAD: "true" }),
    true,
  );
});

Deno.test("usaClientDoUsuario: flag de OUTRA funcao nao vaza", () => {
  // O risco real do canario: ligar uma funcao e mudar o comportamento de outra.
  assertEquals(
    usaClientDoUsuario("analyze-call", { USE_USER_CLIENT_ENRICH_LEAD: "true" }),
    false,
  );
});

Deno.test("usaClientDoUsuario: prefixo parcial nao conta", () => {
  assertEquals(
    usaClientDoUsuario("enrich", { USE_USER_CLIENT_ENRICH_LEAD: "true" }),
    false,
    "enrich nao pode herdar a flag de enrich-lead",
  );
});