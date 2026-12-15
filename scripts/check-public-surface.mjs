#!/usr/bin/env node
// Gate de superfície pública das edge functions (etapa QA-161, achado A-114).
//
// Compara o que `supabase/config.toml` declara com o que o gateway realmente
// faz, para que a diferença não volte a aparecer em silêncio depois de um
// deploy (foi assim que 72 funções ficaram abertas sem declaração — ver
// docs/qa/10-SUPERFICIE-PUBLICA-EDGE.md).
//
// Medição por HTTP, sem credencial: o próprio gateway responde
// `401 {"code":"UNAUTHORIZED_NO_AUTH_HEADER"}` quando exige JWT. Nenhum segredo
// é necessário, então o passo roda em PR de fork sem vazar nada.
//
// ARMADILHA: `OPTIONS` não serve de medida. O gateway devolve 200 de preflight
// mesmo em função fechada; ai-copilot é 200 em OPTIONS e 401 no GET.
//
// Uso:
//   node scripts/check-public-surface.mjs               # bloqueia na divergência
//   node scripts/check-public-surface.mjs --warn        # só avisa (exit 0)
//   node scripts/check-public-surface.mjs --url <base>  # outro projeto
//   node scripts/check-public-surface.mjs --json        # saída para máquina

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const DEFAULT_URL = "https://usyxfpqlsspldubptrdl.supabase.co";
const CLOSED_MARK = "UNAUTHORIZED_NO_AUTH_HEADER";

/** Extrai { slug -> verify_jwt } dos blocos [functions.<slug>] do config.toml. */
export function parseConfigFunctions(toml) {
  const out = new Map();
  let slug = null;
  for (const raw of toml.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const header = line.match(/^\[functions\.([A-Za-z0-9_-]+)\]$/);
    if (header) {
      slug = header[1];
      // default do CLI Supabase: verify_jwt = true
      if (!out.has(slug)) out.set(slug, true);
      continue;
    }
    if (line.startsWith("[")) {
      slug = null;
      continue;
    }
    if (slug) {
      const flag = line.match(/^verify_jwt\s*=\s*(true|false)\b/);
      if (flag) out.set(slug, flag[1] === "true");
    }
  }
  return out;
}

/** Funções que têm código no repositório (pastas em supabase/functions). */
export function listRepoFunctions(dir) {
  return readdirSync(dir)
    .filter((name) => !name.startsWith("_") && !name.includes("."))
    .filter((name) => statSync(join(dir, name)).isDirectory())
    .sort();
}

/**
 * Traduz a resposta do gateway em "aberta" | "fechada".
 * Fechada = 401 com o código do gateway. Qualquer outra coisa significa que o
 * handler executou, logo a função está aberta (pode recusar por credencial
 * própria, o que é outro assunto).
 */
export function classifyGateway(status, body) {
  return status === 401 && String(body).includes(CLOSED_MARK) ? "fechada" : "aberta";
}

/**
 * Divergências entre declaração e realidade.
 * declared: Map<slug, boolean> (true = exige JWT)
 * real: Map<slug, "aberta"|"fechada">
 */
export function diffSurface(declared, real) {
  const divergencias = [];
  for (const [slug, state] of real) {
    if (!declared.has(slug)) {
      // Fechada que não está no config é o default do CLI: não é divergência.
      if (state === "aberta") {
        divergencias.push({
          slug,
          tipo: "aberta_nao_declarada",
          detalhe: "o gateway não exige JWT, mas o config.toml não declara a função",
        });
      }
      continue;
    }
    const declaradaAberta = declared.get(slug) === false;
    if (declaradaAberta && state === "fechada") {
      divergencias.push({
        slug,
        tipo: "declarada_aberta_esta_fechada",
        detalhe: "config.toml diz verify_jwt=false, mas o gateway exige JWT",
      });
    }
    if (!declaradaAberta && state === "aberta") {
      divergencias.push({
        slug,
        tipo: "declarada_fechada_esta_aberta",
        detalhe: "config.toml diz verify_jwt=true, mas o gateway não exige JWT",
      });
    }
  }
  for (const [slug, exigeJwt] of declared) {
    if (exigeJwt === false && !real.has(slug)) {
      divergencias.push({
        slug,
        tipo: "declarada_sem_codigo_ou_ausente",
        detalhe: "config.toml declara a função, mas ela não respondeu em produção",
      });
    }
  }
  return divergencias.sort((a, b) => a.slug.localeCompare(b.slug));
}

/**
 * Nome usado pelo gate da Management API (main). Mantido como alias para que
 * os dois pontos de entrada compartilhem a mesma leitura do config.toml.
 */
export const parseConfigToml = parseConfigFunctions;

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
  const naoPublicadasAbertas = [];
  const naoPublicadas = [];
  for (const [slug, want] of declared) {
    if (!deployed.has(slug)) {
      naoPublicadas.push(slug);
      continue;
    }
    const real = deployed.get(slug);
    if (real !== want) divergentes.push({ slug, declarado: want, real });
  }
  for (const [slug, exigeJwt] of deployed) {
    if (declared.has(slug)) continue;
    // Publicada com verify_jwt=true é o default do CLI (ausente = true): o
    // config.toml não precisaria declarar. Acusar isso como erro gerava ~150
    // ::error:: numa superfície 100% coerente e escondia o caso real (D094).
    if (exigeJwt !== false) continue;
    naoDeclaradas.push(slug);
    naoPublicadasAbertas.push(slug);
  }
  divergentes.sort((a, b) => a.slug.localeCompare(b.slug));
  naoDeclaradas.sort();
  naoPublicadas.sort();
  return { divergentes, naoDeclaradas, naoPublicadas, naoPublicadasAbertas };
}

async function measure(baseUrl, slugs, { timeoutMs = 15000, concurrency = 10 } = {}) {
  const real = new Map();
  let index = 0;
  const workers = Array.from({ length: Math.min(concurrency, slugs.length) }, async () => {
    while (index < slugs.length) {
      const slug = slugs[index++];
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const res = await fetch(`${baseUrl}/functions/v1/${slug}`, {
          method: "GET",
          signal: controller.signal,
        });
        const body = await res.text();
        clearTimeout(timer);
        real.set(slug, classifyGateway(res.status, body));
      } catch {
        real.set(slug, "sem_resposta");
      }
    }
  });
  await Promise.all(workers);
  return real;
}

function main(argv) {
  // Bloqueio e o padrao; --warn rebaixa. --strict existe como sinonimo explicito.
  const warnOnly = argv.includes("--warn") && !argv.includes("--strict");
  const asJson = argv.includes("--json");
  const urlIndex = argv.indexOf("--url");
  const baseUrl = (urlIndex >= 0 ? argv[urlIndex + 1] : process.env.SUPABASE_URL) ?? DEFAULT_URL;

  const declared = parseConfigFunctions(readFileSync("supabase/config.toml", "utf8"));
  const repoFunctions = listRepoFunctions("supabase/functions");

  // Modo offline: compara contra um snapshot da Management API, sem rede.
  const fileIndex = argv.indexOf("--from-file");
  const fromFile = fileIndex >= 0 ? argv[fileIndex + 1] : null;
  if (fromFile) {
    const deployed = toDeployedMap(JSON.parse(readFileSync(fromFile, "utf8")));
    const { divergentes, naoDeclaradas, naoPublicadas } = compareSurface(declared, deployed);
    for (const slug of naoPublicadas) console.log(`aviso: ${slug} declarada no config.toml e ausente do snapshot`);
    for (const d of divergentes) {
      const msg = `${d.slug}: config.toml diz verify_jwt=${d.declarado}, snapshot tem ${d.real}`;
      console.log(warnOnly ? `::warning::${msg}` : `::error::${msg}`);
    }
    for (const slug of naoDeclaradas) {
      console.log(
        `::error::${slug}: publicada com verify_jwt=false sem bloco em supabase/config.toml (endpoint aberto sem declaração)`,
      );
    }
    const total = divergentes.length + naoDeclaradas.length;
    if (total === 0) console.log('Superficie publica coerente com supabase/config.toml.');
    else if (!warnOnly) process.exitCode = 1;
    return Promise.resolve();
  }

  return measure(baseUrl, repoFunctions).then((real) => {
    const divergencias = diffSurface(declared, real);
    const abertas = [...real.values()].filter((s) => s === "aberta").length;

    if (asJson) {
      console.log(JSON.stringify({ baseUrl, declaradas: declared.size, abertas, divergencias }, null, 2));
    } else {
      console.log(
        `Superfície pública: ${repoFunctions.length} funções medidas em ${baseUrl} ` +
          `(${abertas} abertas no gateway, ${declared.size} declaradas no config.toml).`,
      );
      for (const d of divergencias) {
        const msg = `${d.slug}: ${d.tipo} — ${d.detalhe}`;
        console.log(warnOnly ? `::warning::${msg}` : `::error::${msg}`);
      }
      if (divergencias.length === 0) console.log("Sem divergência: config.toml descreve a realidade.");
    }

    if (divergencias.length > 0 && !warnOnly) process.exitCode = 1;
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`check-public-surface falhou: ${err?.message ?? err}`);
    process.exitCode = 1;
  });
}
