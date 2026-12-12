#!/usr/bin/env node
// Etapa 161 do docs/qa/04-PLANO.md (achado A-114): a superficie publica das
// edge functions nao pode divergir do declarado sem alguem perceber.
//
// Por que existe: `supabase/config.toml` diz, funcao por funcao, se o gateway
// exige JWT (`verify_jwt`). Esse arquivo e editado a mao, e o estado real muda
// por deploy (`supabase functions deploy`, dashboard, deploy de outra pessoa).
// A medicao de 07/12/2026 (docs/qa/10-SUPERFICIE-PUBLICA-EDGE.md) encontrou 28
// funcoes declaradas abertas e apenas 7 realmente abertas -- ou seja, a
// declaracao nao descrevia a realidade, e quem lia o config para decidir o que
// e publico decidia com dado errado.
//
// Como compara: Management API (`GET /v1/projects/<ref>/functions`), que
// devolve o `verify_jwt` efetivo sem executar nenhum handler -- diferente de
// sondar o endpoint com POST, que dispararia a funcao em producao.
//
// Modo:
//   --mode=warn   (default) reporta e sai 0. E o estado inicial exigido pela
//                 spec: hoje HA divergencia conhecida, entao bloqueio de cara
//                 so produziria CI vermelha sem corrigir nada.
//   --mode=block  sai 1 quando houver divergencia de `verify_jwt`.
//
// Sem `SUPABASE_ACCESS_TOKEN` o passo avisa e sai 0, igual ao resto do CI deste
// repo (PR de fork nao recebe secret) -- nunca reprova por falta de credencial.
//
// Segredo: o token e lido do ambiente e nunca aparece na saida (A-58).

import { readFileSync, appendFileSync } from "node:fs";

const DEFAULT_REF = "usyxfpqlsspldubptrdl";
const DEFAULT_CONFIG = "supabase/config.toml";
const API_BASE = "https://api.supabase.com";

// [functions.nome] ... verify_jwt = false
// O Supabase CLI assume true quando o bloco nao declara a chave, e este parser
// usa a mesma regra -- senao uma funcao sem a chave seria contada como aberta.
export function parseConfigSurface(toml) {
  const declarado = new Map();
  const linhas = toml.split(/\r?\n/);
  let atual = null;
  for (const linha of linhas) {
    const cabecalho = linha.match(/^\s*\[functions\.["']?([A-Za-z0-9_-]+)["']?\]\s*$/);
    if (cabecalho) {
      atual = cabecalho[1];
      if (!declarado.has(atual)) declarado.set(atual, true);
      continue;
    }
    // Qualquer outro cabecalho encerra o bloco atual.
    if (/^\s*\[/.test(linha)) {
      atual = null;
      continue;
    }
    if (!atual) continue;
    const chave = linha.match(/^\s*verify_jwt\s*=\s*(true|false)\s*(?:#.*)?$/);
    if (chave) declarado.set(atual, chave[1] === "true");
  }
  return declarado;
}

// remote: [{ slug, verify_jwt }]
export function diffSurface(declarado, remoto) {
  const porSlug = new Map();
  for (const f of remoto) {
    if (!f || typeof f.slug !== "string") continue;
    // A API devolve verify_jwt como boolean; ausencia significa o default true.
    porSlug.set(f.slug, f.verify_jwt !== false);
  }

  const divergentes = [];
  const soNoRepo = [];
  for (const [slug, jwtDeclarado] of [...declarado.entries()].sort()) {
    if (!porSlug.has(slug)) {
      soNoRepo.push(slug);
      continue;
    }
    const jwtReal = porSlug.get(slug);
    if (jwtDeclarado !== jwtReal) {
      divergentes.push({
        slug,
        declarado: jwtDeclarado ? "exige JWT" : "aberta",
        real: jwtReal ? "exige JWT" : "aberta",
      });
    }
  }

  const soRemoto = [...porSlug.keys()].filter((s) => !declarado.has(s)).sort();
  return { divergentes, soNoRepo, soRemoto };
}

export function formatReport({ divergentes, soNoRepo, soRemoto }, totalDeclarado, totalRemoto) {
  const linhas = [];
  linhas.push(
    `Superficie declarada: ${totalDeclarado} funcoes | deployadas: ${totalRemoto}`,
  );
  linhas.push("");
  if (divergentes.length === 0) {
    linhas.push("verify_jwt: nenhuma divergencia entre config.toml e o gateway.");
  } else {
    linhas.push(`verify_jwt divergente em ${divergentes.length} funcao(oes):`);
    linhas.push("");
    linhas.push("| funcao | config.toml diz | gateway faz |");
    linhas.push("| --- | --- | --- |");
    for (const d of divergentes) linhas.push(`| \`${d.slug}\` | ${d.declarado} | ${d.real} |`);
  }
  if (soNoRepo.length) {
    linhas.push("");
    linhas.push(`${soNoRepo.length} declarada(s) no repositorio sem deploy: ${soNoRepo.join(", ")}`);
  }
  if (soRemoto.length) {
    linhas.push("");
    linhas.push(`${soRemoto.length} deployada(s) sem bloco no config.toml: ${soRemoto.join(", ")}`);
  }
  return linhas.join("\n");
}

async function buscarRemoto(ref, token) {
  const resp = await fetch(`${API_BASE}/v1/projects/${ref}/functions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) {
    throw new Error(`Management API respondeu ${resp.status} ${resp.statusText}`);
  }
  const corpo = await resp.json();
  if (!Array.isArray(corpo)) throw new Error("Management API devolveu payload inesperado");
  return corpo;
}

async function main() {
  const args = new Map();
  for (const a of process.argv.slice(2)) {
    const m = a.match(/^--([^=]+)=(.*)$/);
    if (m) args.set(m[1], m[2]);
  }
  const modo = args.get("mode") ?? "warn";
  const ref = args.get("project-ref") ?? process.env.SUPABASE_PROJECT_REF ?? DEFAULT_REF;
  const configPath = args.get("config") ?? DEFAULT_CONFIG;

  if (modo !== "warn" && modo !== "block") {
    console.error(`modo invalido: ${modo} (use warn ou block)`);
    process.exit(2);
  }

  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) {
    console.log(
      "::warning::SUPABASE_ACCESS_TOKEN nao configurado - comparacao da superficie publica pulada.",
    );
    console.log(
      "Para rodar localmente: SUPABASE_ACCESS_TOKEN=<pat> node scripts/check-edge-surface.mjs --mode=block",
    );
    return;
  }

  const toml = readFileSync(configPath, "utf8");
  const declarado = parseConfigSurface(toml);
  const remoto = await buscarRemoto(ref, token);
  const diff = diffSurface(declarado, remoto);
  const relatorio = formatReport(diff, declarado.size, remoto.length);

  console.log(relatorio);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `## Superficie publica das edge functions\n\n\`\`\`\n${relatorio}\n\`\`\`\n`,
    );
  }

  if (diff.divergentes.length === 0) return;

  if (modo === "block") {
    console.log(
      "::error::config.toml e gateway divergem em verify_jwt - alinhe o config.toml com o estado real (etapa 160).",
    );
    process.exit(1);
  }
  console.log(
    "::warning::config.toml e gateway divergem em verify_jwt - modo aviso, promova a bloqueio depois de uma semana limpa.",
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.log(`::error::${e.message}`);
    process.exit(1);
  });
}
