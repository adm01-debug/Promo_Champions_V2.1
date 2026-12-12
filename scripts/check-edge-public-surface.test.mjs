import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avaliarSuperficie, funcoesAbertas } from './check-edge-public-surface.mjs';

const toml = secoes =>
  secoes
    .map(([nome, valor]) => `[functions.${nome}]\nverify_jwt = ${valor}\n`)
    .join('\n');

test('le so as secoes com verify_jwt = false', () => {
  const abertas = funcoesAbertas(
    toml([
      ['receive-a', false],
      ['interna-b', true],
      ['receive-c', false],
    ])
  );
  assert.deepEqual(abertas, ['receive-a', 'receive-c']);
});

test('verify_jwt = false comentado nao conta como aberto', () => {
  const abertas = funcoesAbertas(
    '[functions.x]\n# verify_jwt = false\nverify_jwt = true\n'
  );
  assert.deepEqual(abertas, []);
});

test('aberta sem credencial propria e violacao', () => {
  const { violacoes } = avaliarSuperficie({
    abertas: ['receive-a'],
    fontes: { 'receive-a': 'Deno.serve(() => new Response("ok"))' },
    nomesFuncoes: ['receive-a'],
    allowlist: {},
  });
  assert.equal(violacoes.length, 1);
  assert.match(violacoes[0], /receive-a: aberta/);
});

test('aberta com credencial propria passa', () => {
  const { violacoes } = avaliarSuperficie({
    abertas: ['receive-a'],
    fontes: {
      'receive-a':
        "import { verifyHmacSha256Signature } from '../_shared/webhook-auth.ts'",
    },
    nomesFuncoes: ['receive-a'],
    allowlist: {},
  });
  assert.deepEqual(violacoes, []);
});

test('aberta sem index.ts e violacao', () => {
  const { violacoes } = avaliarSuperficie({
    abertas: ['sumiu'],
    fontes: { sumiu: null },
    nomesFuncoes: ['sumiu'],
    allowlist: {},
  });
  assert.equal(violacoes.length, 1);
  assert.match(violacoes[0], /sem supabase\/functions\/sumiu\/index\.ts/);
});

test('entrada de allowlist obsoleta e violacao', () => {
  // "health" deixou de ser aberta: a justificativa escrita virou mentira
  const { violacoes } = avaliarSuperficie({
    abertas: [],
    fontes: {},
    nomesFuncoes: ['health'],
    allowlist: { health: 'sonda' },
  });
  assert.ok(violacoes.some(v => /ALLOWLIST tem "health"/.test(v)));
});

test('allowlist com motivo dispensa credencial propria', () => {
  const { violacoes } = avaliarSuperficie({
    abertas: ['health'],
    fontes: { health: 'Deno.serve(() => new Response("{}"))' },
    nomesFuncoes: ['health'],
    allowlist: { health: 'sonda de disponibilidade' },
  });
  assert.deepEqual(violacoes, []);
});

test('webhook externo nao declarado aberto gera aviso, nao violacao', () => {
  const { violacoes, avisos } = avaliarSuperficie({
    abertas: [],
    fontes: {},
    nomesFuncoes: ['receive-quote-sync', 'winloss-webhook-drain', 'analyze-call'],
    allowlist: {},
  });
  assert.deepEqual(violacoes, []);
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /receive-quote-sync/);
});
