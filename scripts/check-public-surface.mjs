#!/usr/bin/env node
/**
 * Etapa 161 do plano de QA (docs/qa/04-PLANO.md): impede que a superficie
 * publica (funcoes sem verificacao de JWT) divirja de novo.
 *
 * O que faltava: `supabase/config.toml` declara `verify_jwt` por funcao, mas
 * quem manda no gateway e o estado publicado na Management API. Uma funcao com
 * `verify_jwt = false` publicada como `true` (ou o contrario) nao aparece em
 * nenhum gate — foi assim que a divergencia da etapa 160 aconteceu.
 *
 * Como funciona:
 *   1. le `supabase/config.toml` -> { slug: verify_jwt } (ausente = true, o
 *      default do Supabase);
 *   2. le o estado real da Management API (ou de um arquivo, com --from-file);
 *   3. classifica:
 *      - divergente      : declarada e publicada, verify_jwt diferente  (reprova)
 *      - nao-declarada   : publicada sem bloco no config.toml           (reprova)
 *      - nao-publicada   : declarada e ausente do projeto               (avisa)
 *        (e informativo de proposito: hoje ha funcoes no repo que ainda nao
 *        foram deployadas — reprovar por isso deixaria o gate vermelho para
 *        sempre, e o gate existe para divergencia, nao para fila de deploy)
 *
 * Sem credencial (nem SUPABASE_ACCESS_TOKEN nem --from-file) imprime skip e
 * sai 0: gate nunca reprova por ausencia de credencial.
 *
 * Por padrao DIVERGENCIA E AVISO (exit 0). Com --strict reprova (exit 1). A
 * etapa pede "comece como aviso, promova a bloqueio depois de uma semana limpa".
 *
 * Uso:
 *   SUPABASE_ACCESS_TOKEN=... node scripts/check-public-surface.mjs
 *   node scripts/check-public-surface.mjs --from-file docs/estado/functions-snapshot.json
 *   node scripts/check-public-surface.mjs --strict
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const CONFIG = join(ROOT, 'supabase/config.toml');
const API = 'https://api.supabase.com/v1/projects';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const fromFileIdx = args.indexOf('--from-file');
const fromFile = fromFileIdx >= 0 ? args[fromFileIdx + 1] : null;

/**
 * Declaracao de `verify_jwt` por funcao no config.toml.
 * Semantica do TOML: chave ausente vale o default do Supabase, que e `true`.
 */
export function parseConfigToml(text) {
  const declared = new Map();
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#')) continue;
    const section = /^\[functions\.([A-Za-z0-9_-]+)\]$/.exec(line);
    if (section) {
      current = section[1];
      if (!declared.has(current)) declared.set(current, true);
      continue;
    }
    if (/^\[/.test(line)) {
      current = null;
      continue;
    }
    if (current === null) continue;
    const verify = /^verify_jwt\s*=\s*(true|false)\b/.exec(line);
    if (verify) declared.set(current, verify[1] === 'true');
  }
  return declared;
}

function projectRef() {
  if (process.env.SUPABASE_PROJECT_REF) return process.env.SUPABASE_PROJECT_REF;
  const m = /^project_id\s*=\s*"([^"]+)"/m.exec(readFileSync(CONFIG, 'utf8'));
  return m ? m[1] : null;
}

/** Lista publicada -> Map slug -> verify_jwt. */
export function toDeployedMap(list) {
  const deployed = new Map();
  for (const fn of list) {
    const slug = fn.slug ?? fn.name;
    if (!slug) continue;
    deployed.set(slug, fn.verify_jwt !== false);
  }
  return deployed;
}

export function compareSurface(declared, deployed) {
  const divergentes = [];
  const naoDeclaradas = [];
  const naoPublicadas = [];
  for (const [slug, want] of declared) {
    if (!deployed.has(slug)) {
      naoPublicadas.push(slug);
      continue;
    }
    const real = deployed.get(slug);
    if (real !== want) divergentes.push({ slug, declarado: want, real });
  }
  for (const slug of deployed.keys()) {
    if (!declared.has(slug)) naoDeclaradas.push(slug);
  }
  divergentes.sort((a, b) => a.slug.localeCompare(b.slug));
  naoDeclaradas.sort();
  naoPublicadas.sort();
  return { divergentes, naoDeclaradas, naoPublicadas };
}

async function fetchDeployed(ref, token) {
  const res = await fetch(`${API}/${ref}/functions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Management API respondeu ${res.status} ${res.statusText}`);
  }
  const body = await res.json();
  if (!Array.isArray(body)) throw new Error('Management API devolveu corpo inesperado (nao e lista)');
  return body;
}

async function main() {
  const declared = parseConfigToml(readFileSync(CONFIG, 'utf8'));
  let raw = null;
  if (fromFile) {
    raw = JSON.parse(readFileSync(fromFile, 'utf8'));
  } else {
    const token = process.env.SUPABASE_ACCESS_TOKEN;
    const ref = projectRef();
    if (!token || !ref) {
      console.log(
        '::warning::check-public-surface: sem SUPABASE_ACCESS_TOKEN (ou project_id) — comparacao da superficie publica pulada.',
      );
      return 0;
    }
    raw = await fetchDeployed(ref, token);
  }

  const { divergentes, naoDeclaradas, naoPublicadas } = compareSurface(declared, toDeployedMap(raw));

  console.log(`declaradas no config.toml: ${declared.size}`);
  console.log(`publicadas no projeto:     ${toDeployedMap(raw).size}`);
  for (const p of naoPublicadas) console.log(`aviso     nao-publicada  ${p}`);
  for (const d of divergentes) {
    const msg = `divergente  ${d.slug}: config.toml diz verify_jwt=${d.declarado}, projeto tem ${d.real}`;
    console.log(`::error::check-public-surface ${msg}`);
  }
  for (const slug of naoDeclaradas) {
    console.log(`::error::check-public-surface nao-declarada ${slug}: publicada sem bloco em supabase/config.toml`);
  }

  if (divergentes.length === 0 && naoDeclaradas.length === 0) {
    console.log('Superficie publica coerente com supabase/config.toml.');
    return 0;
  }
  if (strict) return 1;
  console.log('::warning::check-public-surface encontrou divergencia (modo aviso; rode com --strict para reprovar).');
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().then(
    (code) => process.exit(code),
    (err) => {
      console.error(`::error::check-public-surface ${err.message}`);
      process.exit(1);
    },
  );
}
