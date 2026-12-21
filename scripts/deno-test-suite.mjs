#!/usr/bin/env node
/**
 * Executor da suíte Deno das edge functions.
 *
 * Dois tiers:
 *   unit  — todo *_test.ts / *.test.ts de supabase/functions que NÃO está em
 *           tests/deno-live-tests.json. Self-contained: deve passar sem secrets
 *           nem rede. Qualquer falha reprova (exit 1).
 *   live  — apenas as suites do manifesto (dependem de backend vivo/secrets).
 *           Sem VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY: puladas com
 *           ::warning:: listando cada arquivo. Com secrets: antes de rodar, um
 *           pre-flight valida a anon key (e a service_role para suites marcadas
 *           com "requer_service_role") contra /rest/v1/ — chave inválida (401)
 *           ou backend inacessível pulam as suites com warning, não reprovam.
 *           Suites que rodam e falham por credencial/autorização
 *           ("Invalid API key", JWT inválido, MissingEnvVars, backend
 *           respondendo 401) viram warning — não reprovam; qualquer outra
 *           falha reprova.
 *   all   — unit + live (default).
 *
 * Uso:
 *   node scripts/deno-test-suite.mjs [--mode unit|live|all] [--verbose]
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const FUNCTIONS_DIR = join(ROOT, 'supabase/functions');
const MANIFEST_PATH = join(ROOT, 'tests/deno-live-tests.json');

const args = process.argv.slice(2);
const mode = args.includes('--mode') ? args[args.indexOf('--mode') + 1] : 'all';
const verbose = args.includes('--verbose');
const isCI = Boolean(process.env.CI);

// Falhas causadas por credencial/ausência de autorização no backend vivo:
// marcadores textuais + backend respondendo 401 onde o teste esperava outro
// status (diff do assertEquals mostra o atual como "-   401").
const CREDENTIAL_FAILURE =
  /Invalid API key|invalid JWT|MissingEnvVarsError|Invalid login credentials|401 Unauthorized|got 401\b|-\s+401\b/i;

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      yield* walk(full);
    } else if (/_test\.ts$|\.test\.ts$/.test(entry)) {
      yield full;
    }
  }
}

const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
const liveFiles = new Set(manifest.suites.map(s => s.file));
const serviceRoleFiles = new Set(
  manifest.suites.filter(s => s.requer_service_role).map(s => s.file)
);
const allFiles = [...walk(FUNCTIONS_DIR)].map(f => relative(ROOT, f)).sort();

const missing = [...liveFiles].filter(f => !allFiles.includes(f));
if (missing.length) {
  console.warn(
    `::warning::Manifesto live lista suites inexistentes: ${missing.join(', ')}`
  );
}

exigirDeno();
await avisarPortaOcupada();

const unitFiles = allFiles.filter(f => !liveFiles.has(f));
const liveList = allFiles.filter(f => liveFiles.has(f));

/**
 * `deno` ausente e dependencia faltando, nao teste reprovado. Sem esta guarda o
 * execFileSync estoura ENOENT e o relatorio final culpa a suite — quem roda
 * `npm run ci:full` sem Deno instalado precisa ler o que instalar, nao um
 * "ENOENT" generico no meio de 130 arquivos.
 */
function exigirDeno() {
  try {
    execFileSync('deno', ['--version'], { stdio: 'ignore', timeout: 30_000 });
  } catch {
    console.error(
      '::error::test:deno exige o Deno instalado (CI usa v2.9.x) e ele nao esta no PATH.\n' +
        '  Instale: curl -fsSL https://deno.land/install.sh | sh\n' +
        '  Ou rode so o front: npm run ci'
    );
    process.exit(1);
  }
}

/**
 * Suites que importam `index.ts` sofrem o `Deno.serve()` do topo do modulo, que
 * sobe na porta 8000. Com qualquer servidor local ocupando 8000 elas reprovam
 * com `AddrInUse (os error 98)` — erro de ambiente que parece falha de codigo e
 * ja custou uma rodada de diagnostico. Avisa antes, para o relatorio nao culpar
 * a suite.
 */
async function avisarPortaOcupada() {
  const { createServer } = await import('node:net');
  const livre = await new Promise(resolve => {
    const srv = createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(8000, '127.0.0.1');
  });
  if (!livre) {
    console.warn(
      '::warning::porta 8000 ocupada: suites que importam index.ts (que faz Deno.serve) vao falhar ' +
        'com AddrInUse. Libere a porta (ex.: um "deno run" esquecido de outra sessao) antes de rodar.'
    );
  }
}

function runSuite(file, extraEnv = {}) {
  try {
    const out = execFileSync(
      'deno',
      [
        'test',
        '--frozen',
        '--no-check',
        '--node-modules-dir=none',
        '--allow-read',
        '--allow-env',
        '--allow-net',
        '--allow-run',
        file,
      ],
      {
        cwd: ROOT,
        env: { ...process.env, ...extraEnv },
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 180_000,
      }
    );
    return { code: 0, out };
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.error(
        '[deno-suite] `deno` não foi encontrado no PATH. Instale o Deno 2.9.x ' +
          '(https://docs.deno.com/runtime/getting_started/installation/) ou rode apenas ' +
          '`npm run ci` (sem os testes de backend).',
      );
      process.exit(2);
    }
    return {
      code: err.status ?? 1,
      out: `${err.stdout ?? ''}\n${err.stderr ?? ''}`,
    };
  }
}

async function checkKey(baseUrl, key) {
  // GET /auth/v1/settings devolve 200 quando a apikey é aceita e 401/403
  // quando inválida. Erro de rede = backend inacessível. (A raiz /rest/v1/
  // não serve de probe: rejeita a apikey publishable — que não é JWT — com
  // 401 mesmo válida, enquanto endpoints de tabela a aceitam.)
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/auth/v1/settings`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(15_000),
    });
    await res.text().catch(() => '');
    return res.status === 401 || res.status === 403 ? 'invalid' : 'ok';
  } catch {
    return 'unreachable';
  }
}

// Esperas entre as tentativas do tier live (ms). O tier live bate na edge
// function PUBLICADA: cold start do contêiner devolve 504 onde o teste espera
// 401 e reprovava o ci-gate de PRs que não tocam edge function nenhuma (#1623 e
// #1624, em 18/12 — a mesma function respondeu 401 em menos de 1s no curl).
// Mesmo remédio do "Post-deploy health check" de .github/workflows/deploy.yml:
// 3 tentativas com espera curta, para não virar alarme falso por
// cold start/transiência. A env existe só para o teste do runner não dormir 30s.
const LIVE_RETRY_DELAYS_MS = (
  process.env.DENO_SUITE_LIVE_RETRY_DELAYS_MS ?? '10000,20000'
)
  .split(',')
  .map(Number);

const esperar = ms => new Promise(resolve => setTimeout(resolve, ms));

async function runTier(label, files, { liveMode }) {
  const passed = [];
  const failed = [];
  const credSkipped = [];
  for (const file of files) {
    let { code, out } = runSuite(file);
    // Só no tier live: no unit nada toca a rede e uma falha é defeito de
    // verdade — retentar lá mascararia bug. Falha de credencial também não
    // retenta: ela já é tratada abaixo (pula com ::warning::).
    for (
      let i = 0;
      liveMode && code !== 0 && !CREDENTIAL_FAILURE.test(out) && i < LIVE_RETRY_DELAYS_MS.length;
      i += 1
    ) {
      const espera = LIVE_RETRY_DELAYS_MS[i];
      console.warn(
        `::warning::${label}: ${file} falhou na tentativa ${i + 1}/${LIVE_RETRY_DELAYS_MS.length + 1} ` +
          `— nova tentativa em ${Math.round(espera / 1000)}s`
      );
      await esperar(espera);
      ({ code, out } = runSuite(file));
    }
    if (code === 0) {
      passed.push(file);
      if (verbose) console.log(`ok   ${file}`);
      continue;
    }
    if (liveMode && CREDENTIAL_FAILURE.test(out)) {
      credSkipped.push(file);
      console.warn(
        `::warning::${label}: ${file} pulada — credencial inválida/ausente (Invalid API key / env)`
      );
      continue;
    }
    failed.push(file);
    console.error(`::error::${label}: ${file} FALHOU`);
    if (verbose || isCI) {
      console.error(out.split('\n').slice(-40).join('\n'));
    }
  }
  return { passed, failed, credSkipped };
}

const summary = { unit: null, live: null };

// `deno.lock` está no formato 5 (Deno >= 2.5, e é 2.9.x no CI). Com um Deno
// mais antigo toda suite falha com "Unsupported lockfile version" — falha que
// parece regressão de teste, mas é do runtime. Avisa uma vez, antes de rodar.
function checkDenoVersion() {
  let raw = '';
  try {
    raw = execFileSync('deno', ['--version'], { encoding: 'utf8' });
  } catch {
    return null;
  }
  const match = raw.match(/deno\s+(\d+)\.(\d+)\.(\d+)/);
  if (!match) return null;
  const [, major, minor] = match.map(Number);
  const lock = readFileSync(join(ROOT, 'deno.lock'), 'utf8');
  const lockVersion = Number((lock.match(/"version":\s*"(\d+)"/) || [])[1] || 0);
  if (lockVersion >= 5 && (major < 2 || (major === 2 && minor < 5))) {
    console.error(
      `[deno-suite] Deno ${major}.${minor}.${match[3]} não entende deno.lock v${lockVersion}. ` +
        'Atualize para Deno 2.9.x (`deno upgrade`) — é a versão usada no CI. ' +
        'Sem isso, TODAS as suites falham com "Unsupported lockfile version" e o resultado não mede o código.'
    );
    process.exit(1);
  }
  return `${major}.${minor}.${match[3]}`;
}

checkDenoVersion();

if (mode === 'unit' || mode === 'all') {
  console.log(`[deno-suite] tier unit: ${unitFiles.length} suites`);
  summary.unit = await runTier('unit', unitFiles, { liveMode: false });
}

function skipAllLive(reason) {
  console.warn(
    `::warning::tier live pulado — ${reason}. ` +
      `${liveList.length} suites live não executaram:`
  );
  for (const f of liveList) console.warn(`::warning::  skip ${f}`);
  summary.live = { skippedAll: true, files: liveList, reason };
}

if (mode === 'live' || mode === 'all') {
  const supaUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!supaUrl || !anonKey) {
    skipAllLive('sem VITE_SUPABASE_URL/VITE_SUPABASE_PUBLISHABLE_KEY');
  } else {
    const anonStatus = await checkKey(supaUrl, anonKey);
    if (anonStatus !== 'ok') {
      skipAllLive(
        anonStatus === 'invalid'
          ? 'VITE_SUPABASE_PUBLISHABLE_KEY inválida (backend respondeu 401)'
          : `backend ${supaUrl} inacessível`
      );
    } else {
      let runnable = liveList;
      const preSkipped = [];
      const needsService = liveList.filter(f => serviceRoleFiles.has(f));
      if (needsService.length) {
        const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
        const serviceStatus = serviceKey
          ? await checkKey(supaUrl, serviceKey)
          : 'missing';
        if (serviceStatus !== 'ok') {
          const label =
            serviceStatus === 'missing'
              ? 'SUPABASE_SERVICE_ROLE_KEY ausente'
              : serviceStatus === 'invalid'
                ? 'SUPABASE_SERVICE_ROLE_KEY inválida (401)'
                : 'backend inacessível para service_role';
          for (const f of needsService) {
            preSkipped.push(f);
            console.warn(`::warning::live: ${f} pulada — ${label}`);
          }
          runnable = liveList.filter(f => !serviceRoleFiles.has(f));
        }
      }
      console.log(`[deno-suite] tier live: ${runnable.length} suites`);
      summary.live = await runTier('live', runnable, { liveMode: true });
      summary.live.preSkipped = preSkipped;
    }
  }
}

const failures = (summary.unit?.failed.length ?? 0) + (summary.live?.failed?.length ?? 0);
console.log('\n[deno-suite] resumo');
console.log(
  `  unit: ${summary.unit?.passed.length ?? 0} ok / ${summary.unit?.failed.length ?? 0} falhas`
);
if (summary.live?.skippedAll) {
  console.log(`  live: ${summary.live.files.length} puladas (sem secrets)`);
} else if (summary.live) {
  const skipped =
    summary.live.credSkipped.length + (summary.live.preSkipped?.length ?? 0);
  console.log(
    `  live: ${summary.live.passed.length} ok / ${summary.live.failed.length} falhas / ${skipped} puladas por credencial`
  );
}

process.exit(failures > 0 ? 1 : 0);
