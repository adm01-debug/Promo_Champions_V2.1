#!/usr/bin/env node
/**
 * Gate da Fase 3 do SEC-08 (docs/SEC-08_SERVICE_ROLE_AUDIT.md:64):
 * "Rejeicao CI se SUPABASE_SERVICE_ROLE_KEY for usado sem getServiceClient".
 *
 * Por que getServiceClient e nao createClient direto: `_shared/auth-client.ts`
 * concentra a criacao do cliente privilegiado em UM lugar que exige um
 * `reason` (string) explicando por que aquela funcao precisa furar RLS. Sem
 * essa disciplina, cada funcao nova inventa o proprio `createClient(...,
 * SERVICE_ROLE)` e ninguem sabe depois por que aquela funcao tem poder total
 * sobre o banco.
 *
 * Por que ratchet e nao bloqueio total: quando este gate nasceu havia **107**
 * funcoes com uso direto. Reprovar tudo deixaria o repo inteiro vermelho e
 * obrigaria a "consertar" 107 funcoes de uma vez - o oposto de seguro. Entao:
 *
 *   - o arquivo `scripts/service-role-baseline.json` congela a lista atual;
 *   - funcao/arquivo NOVO com a key: falha (nao esta na baseline);
 *   - arquivo da baseline que ganhou uma ocorrencia A MAIS: falha (o numero
 *     por arquivo e travado, nao so o nome do arquivo);
 *   - migrar uma funcao para `getServiceClient` reduz a baseline: rode
 *     `--update` e commite o JSON menor.
 *
 * O ratchet e por arquivo e por contagem de proposito: barrar 107 funcoes de
 * uma vez so geraria um "conserto" em massa sem revisao caso a caso, que e o
 * risco que este gate existe para evitar. O que ele impede e a regressao:
 * nenhuma funcao nova nasce com a key crua.
 *
 * Uso:
 *   node scripts/check-service-role-usage.mjs            # gate
 *   node scripts/check-service-role-usage.mjs --update   # regrava a baseline
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const FUNCTIONS_ROOT = join(ROOT, 'supabase', 'functions');
const BASELINE_PATH = join(ROOT, 'scripts', 'service-role-baseline.json');

const KEY = 'SUPABASE_SERVICE_ROLE_KEY';

const args = process.argv.slice(2);
const doUpdate = args.includes('--update');

function listarArquivos(dir) {
  const out = [];
  const walk = d => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue;
      const full = join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      // Teste nao e codigo de producao: o caminho que ele exercita ja e verificado no arquivo real.
      else if (entry.name.endsWith('.ts') && !entry.name.endsWith('_test.ts'))
        out.push(full);
    }
  };
  walk(dir);
  return out;
}

if (!existsSync(FUNCTIONS_ROOT)) {
  console.log(
    '::warning::check-service-role-usage: supabase/functions ausente, gate pulado.'
  );
  process.exit(0);
}

/** @type {Map<string, number>} ocorrencias de service_role por arquivo */
const ocorrencias = new Map();

for (const arquivo of listarArquivos(FUNCTIONS_ROOT)) {
  const rel = relative(ROOT, arquivo).split(sep).join('/');
  const linhas = readFileSync(arquivo, 'utf8').split(/\r?\n/);
  let total = 0;
  for (const texto of linhas) {
    if (!texto.includes(KEY)) continue;
    // Comentario/docstring nao e uso: o nome da key em prosa nao cria cliente.
    const semEspaco = texto.trim();
    if (
      semEspaco.startsWith('//') ||
      semEspaco.startsWith('*') ||
      semEspaco.startsWith('/*')
    )
      continue;
    total += 1;
  }
  if (total > 0) ocorrencias.set(rel, total);
}

if (doUpdate) {
  const ordenado = Object.fromEntries(
    [...ocorrencias.entries()].sort(([a], [b]) => a.localeCompare(b))
  );
  writeFileSync(BASELINE_PATH, JSON.stringify(ordenado, null, 2) + '\n', 'utf8');
  console.log('[service-role] baseline regravada: ' + ocorrencias.size + ' arquivos.');
  process.exit(0);
}

let baseline = {};
if (existsSync(BASELINE_PATH)) {
  baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
}

const novos = [];
const aumentaram = [];

for (const [arquivo, total] of ocorrencias) {
  const limite = baseline[arquivo];
  if (limite === undefined) {
    novos.push({ arquivo, total });
  } else if (total > limite) {
    aumentaram.push({ arquivo, total, limite });
  }
}

if (novos.length || aumentaram.length) {
  console.error('[service-role] FAIL - uso de ' + KEY + ' fora da baseline:');
  for (const n of novos)
    console.error('  + NOVO     ' + n.arquivo + ' (' + n.total + ' ocorrencia[s])');
  for (const a of aumentaram) {
    console.error('  ~ AUMENTOU ' + a.arquivo + ' (' + a.limite + ' -> ' + a.total + ')');
  }
  console.error('');
  console.error('Funcao nova deve usar `getUserClient(req)` (RLS do usuario) ou');
  console.error(
    '`getServiceClient(reason)` (_shared/auth-client.ts) - nunca a key crua.'
  );
  process.exit(1);
}

const reduziu = Object.keys(baseline).filter(k => !ocorrencias.has(k)).length;
console.log(
  '[service-role] ok - ' +
    ocorrencias.size +
    ' arquivos na baseline, nenhum uso novo.' +
    (reduziu
      ? ' (' + reduziu + ' arquivo(s) migrado(s) - rode --update para baixar a baseline)'
      : '')
);
