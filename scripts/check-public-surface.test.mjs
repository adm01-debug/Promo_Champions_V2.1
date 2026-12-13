import assert from 'node:assert/strict';
import test from 'node:test';
import { compareSurface, parseConfigToml, toDeployedMap } from './check-public-surface.mjs';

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

test('compareSurface acusa funcao publicada sem bloco no config.toml', () => {
  const declared = parseConfigToml('[functions.conhecida]\nverify_jwt = true\n');
  const deployed = toDeployedMap([
    { slug: 'conhecida', verify_jwt: true },
    { slug: 'fantasma', verify_jwt: true },
  ]);
  const r = compareSurface(declared, deployed);
  assert.deepEqual(r.naoDeclaradas, ['fantasma']);
});

test('funcao declarada e nao publicada e aviso, nao divergencia', () => {
  const declared = parseConfigToml('[functions.futura]\nverify_jwt = false\n');
  const r = compareSurface(declared, toDeployedMap([]));
  assert.deepEqual(r.naoPublicadas, ['futura']);
  assert.deepEqual(r.divergentes, []);
  assert.deepEqual(r.naoDeclaradas, []);
});
