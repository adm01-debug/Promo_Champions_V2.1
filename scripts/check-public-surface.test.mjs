import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyGateway,
  compareSurface,
  diffSurface,
  parseConfigFunctions,
  parseConfigToml,
  toDeployedMap,
} from "./check-public-surface.mjs";


test("parseConfigFunctions lê blocos e respeita o default do CLI (verify_jwt=true)", () => {
  const toml = `
project_id = "x"

[functions.a]
verify_jwt = false

# comentário dentro do próximo bloco
[functions.b]
# verify_jwt = false
verify_jwt = true

[functions.c]
`;

  const got = parseConfigFunctions(toml);
  assert.equal(got.get("a"), false);
  assert.equal(got.get("b"), true);
  assert.equal(got.get("c"), true);
});

test("classifyGateway só chama de fechada o 401 do gateway", () => {
  assert.equal(
    classifyGateway(401, '{"code":"UNAUTHORIZED_NO_AUTH_HEADER","message":"Missing authorization header"}'),
    "fechada",
  );
  // 401 do próprio handler = aberta: a credencial foi conferida no código
  assert.equal(classifyGateway(401, '{"error":"invalid_signature"}'), "aberta");
  assert.equal(classifyGateway(405, '{"error":"method_not_allowed"}'), "aberta");
  assert.equal(classifyGateway(200, '{"status":"ok"}'), "aberta");
});

test("diffSurface acusa aberta não declarada e declarada que está fechada", () => {
  const declared = new Map([
    ["aberta-ok", false],
    ["mentirosa", false],
  ]);
  const real = new Map([
    ["aberta-ok", "aberta"],
    ["mentirosa", "fechada"],
    ["surpresa", "aberta"],
  ]);

  const tipos = diffSurface(declared, real).map((d) => `${d.slug}:${d.tipo}`);
  assert.deepEqual(tipos, [
    "mentirosa:declarada_aberta_esta_fechada",
    "surpresa:aberta_nao_declarada",
  ]);
});

test("diffSurface não acusa nada quando declaração bate com a realidade", () => {
  const declared = new Map([
    ["a", false],
    ["b", true],
  ]);
  const real = new Map([
    ["a", "aberta"],
    ["b", "fechada"],
  ]);
  assert.deepEqual(diffSurface(declared, real), []);
});

const CONFIG = `
project_id = "abc"

[functions.sem-jwt]
# comentario no meio do bloco
verify_jwt = false

[functions.com-jwt]
verify_jwt = true

[functions.sem-declaracao]
`;

test('parseConfigToml le verify_jwt e assume true quando o bloco nao declara', () => {
  const declared = parseConfigToml(CONFIG);
  assert.equal(declared.get('sem-jwt'), false);
  assert.equal(declared.get('com-jwt'), true);
  assert.equal(declared.get('sem-declaracao'), true);
});

test('parseConfigToml ignora chaves fora de um bloco [functions.*]', () => {
  const declared = parseConfigToml('project_id = "abc"\nverify_jwt = false\n');
  assert.equal(declared.size, 0);
});

test('toDeployedMap usa slug e trata verify_jwt ausente como true', () => {
  const deployed = toDeployedMap([
    { slug: 'a', verify_jwt: false },
    { slug: 'b' },
  ]);
  assert.equal(deployed.get('a'), false);
  assert.equal(deployed.get('b'), true);
});

test('compareSurface nao acusa nada quando config e projeto concordam', () => {
  const declared = parseConfigToml(CONFIG);
  const deployed = toDeployedMap([
    { slug: 'sem-jwt', verify_jwt: false },
    { slug: 'com-jwt', verify_jwt: true },
    { slug: 'sem-declaracao', verify_jwt: true },
  ]);
  const r = compareSurface(declared, deployed);
  assert.deepEqual(r.divergentes, []);
  assert.deepEqual(r.naoDeclaradas, []);
  assert.deepEqual(r.naoPublicadas, []);
});

test('compareSurface acusa verify_jwt divergente — o caso que a etapa existe para pegar', () => {
  const declared = parseConfigToml('[functions.sem-jwt]\nverify_jwt = false\n');
  const deployed = toDeployedMap([{ slug: 'sem-jwt', verify_jwt: true }]);
  const r = compareSurface(declared, deployed);
  assert.deepEqual(r.divergentes, [{ slug: 'sem-jwt', declarado: false, real: true }]);
});

test('compareSurface acusa funcao publicada aberta sem bloco no config.toml', () => {
  const declared = parseConfigToml('[functions.conhecida]\nverify_jwt = true\n');
  const deployed = toDeployedMap([
    { slug: 'conhecida', verify_jwt: true },
    { slug: 'fantasma', verify_jwt: false },
  ]);
  const r = compareSurface(declared, deployed);
  assert.deepEqual(r.naoDeclaradas, ['fantasma']);
  assert.deepEqual(r.naoPublicadasAbertas, ['fantasma']);
});

test('funcao publicada fechada sem bloco nao e erro (verify_jwt ausente = true, o default)', () => {
  const declared = parseConfigToml('[functions.conhecida]\nverify_jwt = true\n');
  const deployed = toDeployedMap([
    { slug: 'conhecida', verify_jwt: true },
    // 150 funcoes assim existem hoje: publicadas e nao declaradas.
    { slug: 'implicita', verify_jwt: true },
  ]);
  const r = compareSurface(declared, deployed);
  assert.deepEqual(r.naoDeclaradas, []);
  assert.deepEqual(r.divergentes, []);
});

test('funcao declarada e nao publicada e aviso, nao divergencia', () => {
  const declared = parseConfigToml('[functions.futura]\nverify_jwt = false\n');
  const r = compareSurface(declared, toDeployedMap([]));
  assert.deepEqual(r.naoPublicadas, ['futura']);
  assert.deepEqual(r.divergentes, []);
  assert.deepEqual(r.naoDeclaradas, []);
});
