// Teste do comparador da etapa 161 (achado A-114). Cobre o parser do
// config.toml e a comparacao com a Management API sem rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseConfigSurface, diffSurface, formatReport } from "./check-edge-surface.mjs";

const CONFIG = `
project_id = "abc"

[functions.health]
verify_jwt = false

[functions.export-data]
verify_jwt = true

# bloco sem a chave: o CLI assume true
[functions.sem-chave]

[functions."com-hifen"]
verify_jwt = false
`;

test("parser le verify_jwt por bloco e assume true quando a chave falta", () => {
  const d = parseConfigSurface(CONFIG);
  assert.equal(d.get("health"), false);
  assert.equal(d.get("export-data"), true);
  assert.equal(d.get("sem-chave"), true);
  assert.equal(d.get("com-hifen"), false);
  assert.equal(d.size, 4);
});

test("parser nao confunde chave de outro cabecalho com verify_jwt de funcao", () => {
  const d = parseConfigSurface(`
[functions.a]
verify_jwt = false

[edge_runtime.secrets]
verify_jwt = false
`);
  assert.equal(d.get("a"), false);
  assert.equal(d.size, 1);
});

test("divergencia de verify_jwt volta nos dois sentidos", () => {
  const declarado = new Map([["aberta", false], ["fechada", true]]);
  const { divergentes, soNoRepo, soRemoto } = diffSurface(declarado, [
    { slug: "aberta", verify_jwt: true },
    { slug: "fechada", verify_jwt: false },
  ]);
  assert.deepEqual(divergentes, [
    { slug: "aberta", declarado: "aberta", real: "exige JWT" },
    { slug: "fechada", declarado: "exige JWT", real: "aberta" },
  ]);
  assert.deepEqual(soNoRepo, []);
  assert.deepEqual(soRemoto, []);
});

test("funcao declarada sem deploy e deployada sem declaracao sao reportadas, nao divergencia", () => {
  const declarado = new Map([["so-repo", false], ["igual", false]]);
  const r = diffSurface(declarado, [
    { slug: "igual", verify_jwt: false },
    { slug: "so-remoto", verify_jwt: false },
  ]);
  assert.deepEqual(r.divergentes, []);
  assert.deepEqual(r.soNoRepo, ["so-repo"]);
  assert.deepEqual(r.soRemoto, ["so-remoto"]);
});

test("match exato: nenhuma divergencia", () => {
  const declarado = new Map([["health", false], ["export-data", true]]);
  const r = diffSurface(declarado, [
    { slug: "health", verify_jwt: false },
    { slug: "export-data", verify_jwt: true },
  ]);
  assert.deepEqual(r.divergentes, []);
  assert.match(formatReport(r, 2, 2), /nenhuma divergencia/);
});

test("relatorio nomeia a funcao que diverge", () => {
  const declarado = new Map([["twilio-call-twiml", false]]);
  const r = diffSurface(declarado, [{ slug: "twilio-call-twiml", verify_jwt: true }]);
  const texto = formatReport(r, 1, 1);
  assert.match(texto, /twilio-call-twiml/);
  assert.match(texto, /aberta/);
  assert.match(texto, /exige JWT/);
});

test("verify_jwt ausente na resposta da API conta como exige JWT", () => {
  const declarado = new Map([["x", false]]);
  const r = diffSurface(declarado, [{ slug: "x" }]);
  assert.equal(r.divergentes.length, 1);
  assert.equal(r.divergentes[0].real, "exige JWT");
});
