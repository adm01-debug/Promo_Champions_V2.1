// Testes do executor da suíte Deno (scripts/deno-test-suite.mjs):
//   node --test scripts/deno-test-suite.test.mjs
//
// O runner é um script Node que só chama `deno test` por fora, então dá para
// exercitá-lo SEM rede e SEM Deno instalado: um `deno` de mentira no PATH
// decide quando cada suite falha, e um servidor HTTP local responde o
// /auth/v1/settings que o pré-flight de credencial consulta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(ROOT, 'scripts/deno-test-suite.mjs');

/**
 * Cria um `deno` falso no PATH. Ele responde `--version` com a 2.9.0 (o runner
 * recusa lockfile v5 em Deno antigo) e, em `deno test <...> <arquivo>`, conta
 * quantas vezes cada arquivo foi chamado: falha nas primeiras
 * FAKE_DENO_FALHAS chamadas e passa daí em diante.
 */
function criarDenoFalso() {
  const dir = mkdtempSync(join(tmpdir(), 'deno-suite-test-'));
  const contadores = join(dir, 'contadores');
  mkdirSync(contadores);
  const bin = join(dir, 'deno');
  writeFileSync(
    bin,
    [
      '#!/bin/bash',
      'if [ "$1" = "--version" ]; then echo "deno 2.9.0 (release)"; exit 0; fi',
      'arquivo="${@: -1}"',
      'chave=$(echo "$arquivo" | tr "/" "_")',
      'contador="$FAKE_DENO_CONTADORES/$chave"',
      'n=$(cat "$contador" 2>/dev/null || echo 0)',
      'n=$((n + 1))',
      'echo "$n" > "$contador"',
      'if [ "$n" -le "$FAKE_DENO_FALHAS" ]; then',
      '  echo "$FAKE_DENO_MENSAGEM"',
      '  exit 1',
      'fi',
      'echo "ok | $arquivo"',
      'exit 0',
    ].join('\n'),
    { mode: 0o755 }
  );
  chmodSync(bin, 0o755);
  return { dir, bin, contadores };
}

/**
 * Sobe um backend de mentira: o pré-flight do tier live faz fetch em
 * /auth/v1/settings e trata != 401/403 como credencial boa.
 */
async function subirBackendFalso() {
  const server = createServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{"external":{}}');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { url: `http://127.0.0.1:${port}`, fechar: () => server.close() };
}

// spawn assíncrono de propósito: o backend de mentira roda neste mesmo
// processo, e um spawnSync travaria o event loop (o pré-flight não teria quem
// responder e o tier live seria pulado por "backend inacessível").
function rodar({ modo, falhas, mensagem = 'AssertionError: Values are not equal.', env = {} }) {
  const falso = criarDenoFalso();
  const filho = spawn(process.execPath, [SCRIPT, '--mode', modo, '--verbose'], {
    cwd: ROOT,
    timeout: 120_000,
    env: {
      ...process.env,
      PATH: `${falso.dir}:${process.env.PATH}`,
      FAKE_DENO_CONTADORES: falso.contadores,
      FAKE_DENO_FALHAS: String(falhas),
      FAKE_DENO_MENSAGEM: mensagem,
      // espera curta: o valor real (10s, 20s) tornaria o teste inviável
      DENO_SUITE_LIVE_RETRY_DELAYS_MS: '10,20',
      NO_PROXY: '127.0.0.1,localhost',
      no_proxy: '127.0.0.1,localhost',
      CI: '',
      ...env,
    },
  });
  let stdout = '';
  let stderr = '';
  filho.stdout.on('data', d => (stdout += d));
  filho.stderr.on('data', d => (stderr += d));
  return new Promise((resolve, reject) => {
    filho.on('error', reject);
    filho.on('close', status => resolve({ status, stdout, stderr }));
  });
}

async function rodarLive(opcoes) {
  const backend = await subirBackendFalso();
  try {
    // await dentro do try: sem ele o finally fecharia o backend antes do
    // pré-flight do runner conseguir consultá-lo.
    return await rodar({
      ...opcoes,
      modo: 'live',
      env: {
        VITE_SUPABASE_URL: backend.url,
        VITE_SUPABASE_PUBLISHABLE_KEY: 'chave-de-mentira',
        SUPABASE_SERVICE_ROLE_KEY: 'service-de-mentira',
        ...(opcoes.env ?? {}),
      },
    });
  } finally {
    backend.fechar();
  }
}

test('live: suite que falha duas vezes e passa na terceira não reprova o job', async () => {
  const r = await rodarLive({ falhas: 2 });
  const saida = `${r.stdout}${r.stderr}`;
  assert.equal(r.status, 0, `esperava exit 0, veio ${r.status}:\n${saida}`);
  assert.match(saida, /live: 9 ok \/ 0 falhas/);
  assert.doesNotMatch(saida, /FALHOU/);
  // cada tentativa extra precisa aparecer no log, senão o CI mente sobre flake
  assert.match(
    saida,
    /::warning::live: supabase\/functions\/start-race-season\/index_test\.ts falhou na tentativa 1\/3 — nova tentativa em 0s/
  );
  assert.match(
    saida,
    /::warning::live: supabase\/functions\/start-race-season\/index_test\.ts falhou na tentativa 2\/3 — nova tentativa em 0s/
  );
});

test('live: suite que falha nas três tentativas reprova o job', async () => {
  const r = await rodarLive({ falhas: 99 });
  const saida = `${r.stdout}${r.stderr}`;
  assert.equal(r.status, 1, `esperava exit 1, veio ${r.status}`);
  assert.match(saida, /::error::live: supabase\/functions\/start-race-season\/index_test\.ts FALHOU/);
  assert.match(saida, /live: 0 ok \/ 9 falhas/);
  // 2 avisos de nova tentativa por suite, nem mais nem menos
  assert.equal((saida.match(/falhou na tentativa 1\/3/g) ?? []).length, 9);
  assert.equal((saida.match(/falhou na tentativa 2\/3/g) ?? []).length, 9);
  assert.equal((saida.match(/falhou na tentativa 3\/3/g) ?? []).length, 0);
});

test('live: falha de credencial continua pulando na hora, sem retentar', async () => {
  const r = await rodarLive({ falhas: 99, mensagem: 'error: Invalid API key' });
  const saida = `${r.stdout}${r.stderr}`;
  assert.equal(r.status, 0, `esperava exit 0, veio ${r.status}:\n${saida}`);
  assert.match(saida, /puladas por credencial/);
  assert.doesNotMatch(saida, /nova tentativa/);
});

test('unit: falha no tier unit não ganha nova tentativa', async () => {
  const r = await rodar({ modo: 'unit', falhas: 1 });
  const saida = `${r.stdout}${r.stderr}`;
  assert.equal(r.status, 1, 'falha no tier unit tem de reprovar na primeira');
  assert.doesNotMatch(saida, /nova tentativa/);
  assert.match(saida, /unit: 0 ok \/ \d+ falhas/);
});
