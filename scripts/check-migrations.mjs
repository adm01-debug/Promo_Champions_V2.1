#!/usr/bin/env node
// Gate de higiene de migrations (pacote auditoria DB/integridade, 2026-10-01).
//
// Invariantes verificadas em TODO PR (scan do diretório):
//   1. Todo arquivo em supabase/migrations/ segue ^\d{8,14}_.*\.sql$
//      (sem testes, docs ou versões com letras misturadas ao timestamp).
//   2. Versões (prefixo antes do primeiro "_") são únicas.
//   3. Nenhuma migration é vazia (só comentários/espaços) e nenhuma começa
//      com BOM UTF-8 (EF BB BF): o BOM é invisível na revisão e quebra o
//      replay por ferramentas de linha de comando.
//
// Regras sobre ARQUIVOS NOVOS (só com --base <ref>, diff contra a base do PR):
//   4. Migration adicionada no PR precisa ter versão estritamente MAIOR que
//      todas as versões já presentes na base (timestamp crescente, AGENTS.md §7).
//   5. Migration nova com CREATE TABLE exige ENABLE ROW LEVEL SECURITY
//      no mesmo arquivo.
//   6. Migrations novas não podem conter literais *.supabase.co nem tokens
//      JWT ('eyJhbGci' é o prefixo base64 de {"alg":"HS256",...}).
//   7. Migrations novas não podem ter DELETE FROM sem WHERE nem TRUNCATE
//      (ambos limpam a tabela inteira sem possibilidade de escopo). DROP
//      TABLE/FUNCTION fica de fora desta regra de propósito: não aceita
//      WHERE, é uso legítimo e recorrente (ex.: remover função morta), e já
//      passa por revisão humana obrigatória via AGENTS.md §5.8 (toda DDL
//      fica com PR aberta para o dono decidir). Escape: comentário
//      '-- DELETE/TRUNCATE SEM WHERE: INTENCIONAL' em qualquer linha do
//      arquivo.
//
//   8. (aviso, não bloqueia) PR que adiciona migration e não toca
//      supabase/schema.sql gera ::warning::. schema.sql é a rede de segurança
//      do schema (migrations não replayam — ver cabeçalho do arquivo) e
//      envelhece sozinho se nada cobrar a regeneração. Fica aviso, não erro:
//      a regeneração depende de introspecção do banco de produção, que não
//      roda neste gate, e bloquear todo PR de migration até lá travaria toda
//      a fila de PRs abertas que já adicionam migration sem tocar schema.sql.
//
//   9. Versão declarada por este PR não pode estar declarada também em OUTRO
//      PR aberto. As regras 2 e 4 só comparam contra o próprio diretório e
//      contra a base, então dois PRs abertos podiam declarar a MESMA versão e
//      os dois passavam verdes. O segundo a mergear perde o arquivo em
//      silêncio: apply-migration.yml confere o ledger
//      (supabase_migrations.schema_migrations) e NÃO reaplica versão já
//      registrada — nenhum job fica vermelho, a DDL simplesmente nunca roda.
//      Aconteceu em 18/12/2026 com as versões 20270120000000 e 20270121000000
//      (PRs #1591/#1602 e #1592/#1603).
//      Esta regra só roda no CI de pull_request: precisa de GITHUB_TOKEN,
//      GITHUB_REPOSITORY e do número do PR. Faltando qualquer um, ou se a API
//      falhar, vira ::warning:: e não bloqueia — assim `npm run
//      check:migrations` local continua funcionando offline.
//
// Renomeações (status R no diff) só validam o novo nome — não introduzem
// SQL novo, então as regras 4-8 não se aplicam. A regra 9 é exceção: a
// renomeação É a forma de resolver a colisão, então o novo nome entra na
// comparação entre PRs.
//
// Uso:
//   node scripts/check-migrations.mjs                  # invariantes do diretório
//   node scripts/check-migrations.mjs --base origin/main   # + regras de arquivo novo

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MIGRATIONS_DIR = 'supabase/migrations';
const NAME_PATTERN = /^\d{8,14}_.*\.sql$/;
const CREATE_TABLE = /\bCREATE\s+TABLE\b/i;
const ENABLE_RLS = /\bENABLE\s+ROW\s+LEVEL\s+SECURITY\b/i;
const FORBIDDEN_LITERALS = [
  { pattern: /[a-z0-9-]+\.supabase\.co/gi, label: 'URL *.supabase.co' },
  { pattern: /eyJhbGci[A-Za-z0-9_-]*/g, label: "token JWT (prefixo 'eyJhbGci')" },
];
const DESTRUCTIVE_EXEMPTION = /DELETE\/TRUNCATE SEM WHERE: INTENCIONAL/;

// BOM UTF-8 (EF BB BF) na frente do arquivo: valido em texto, invalido para
// quem faz replay de SQL - o primeiro statement chega com os bytes grudados.
export function hasUtf8Bom(bytes) {
  return bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
}

// Recebe SQL já sem comentários e sem literais de string (structuralView),
// devolve uma mensagem por statement destrutivo sem escopo encontrado.
// Statement = texto entre ';' — aproximação suficiente para este gate
// (mesmo nível de precisão das regras 5-6 acima, que também não fazem
// parsing completo de SQL); blocos DO $$ ... $$ ainda são cobertos porque
// cada comando interno também termina em ';'.
export function findDestructiveWithoutScope(strippedSql) {
  const problems = [];
  for (const statement of strippedSql.split(';')) {
    // Hardening legítimo cita a palavra sem executar nada: REVOKE TRUNCATE...
    // FROM anon e trigger ... ON TRUNCATE. Só o TRUNCATE executável conta (D081).
    // O laço abaixo remove o privilégio citado, de um em um, sem engolir o
    // TRUNCATE executável que apareça depois na mesma migration.
    let semHardening = statement;
    let antes;
    do {
      antes = semHardening;
      semHardening = semHardening
        .replace(/\b(?:ON|OR)\s+TRUNCATE\b/gi, ' ')
        .replace(/\b(?:AFTER|BEFORE|INSTEAD\s+OF)\s+TRUNCATE\b/gi, ' ')
        .replace(/\b(?:REVOKE|GRANT)\b[^;]*?\bTRUNCATE\b/gi, ' ');
    } while (semHardening !== antes);
    if (/\bTRUNCATE\b/i.test(semHardening)) {
      problems.push('TRUNCATE (limpa a tabela inteira, não aceita WHERE)');
    }
    if (/\bDELETE\s+FROM\b/i.test(statement) && !/\bWHERE\b/i.test(statement)) {
      problems.push('DELETE FROM sem WHERE');
    }
  }
  return problems;
}

// Regra 9: compara as versões declaradas por ESTE PR com as declaradas por
// cada outro PR aberto. Pura de propósito — a parte que fala com a API do
// GitHub fica fora, para o teste cobrir a regra sem rede.
//
// versoesDoPr: array de versões (string de dígitos) adicionadas/renomeadas aqui.
// prsAbertas: [{ numero, versoes: [...] }] — já sem o próprio PR.
export function colisoesDeVersao(versoesDoPr, prsAbertas) {
  const minhas = new Set(versoesDoPr);
  const problemas = [];
  for (const { numero, versoes } of prsAbertas) {
    const colididas = [...new Set(versoes)].filter(v => minhas.has(v)).sort();
    for (const versao of colididas) {
      problemas.push(
        `versão '${versao}' já está declarada pelo PR aberto #${numero} — ` +
          'quem mergear depois tem o arquivo ignorado em silêncio pelo ledger ' +
          '(apply-migration.yml não reaplica versão registrada). Renomeie a sua ' +
          'migration para um timestamp maior.'
      );
    }
  }
  return problemas;
}

// Número do PR em execução. No Actions vem do payload do evento
// (GITHUB_EVENT_PATH); fora dele, de --pr <n>, útil para reproduzir à mão.
function numeroDoPrAtual() {
  const indice = process.argv.indexOf('--pr');
  if (indice >= 0 && /^\d+$/.test(process.argv[indice + 1] ?? '')) {
    return Number(process.argv[indice + 1]);
  }
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath) return null;
  try {
    const evento = JSON.parse(readFileSync(eventPath, 'utf8'));
    return typeof evento?.pull_request?.number === 'number'
      ? evento.pull_request.number
      : null;
  } catch {
    return null;
  }
}

async function githubApi(caminho, token) {
  const resposta = await fetch(`https://api.github.com${caminho}`, {
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'check-migrations',
    },
  });
  if (!resposta.ok) {
    throw new Error(`GET ${caminho} -> HTTP ${resposta.status}`);
  }
  return resposta.json();
}

// Para cada PR aberto que NÃO é o atual, as versões de migration que ele
// declara (arquivos com status 'added' ou 'renamed' em supabase/migrations/).
export async function versoesPorPrAberto(repo, token, prAtual) {
  const abertas = await githubApi(`/repos/${repo}/pulls?state=open&per_page=100`, token);
  const resultado = [];
  for (const pr of abertas) {
    if (pr.number === prAtual) continue;
    const arquivos = await githubApi(
      `/repos/${repo}/pulls/${pr.number}/files?per_page=100`,
      token
    );
    const versoes = arquivos
      .filter(a => a.status === 'added' || a.status === 'renamed')
      .filter(a => a.filename.startsWith(`${MIGRATIONS_DIR}/`))
      .map(a => a.filename.slice(MIGRATIONS_DIR.length + 1))
      .filter(nome => NAME_PATTERN.test(nome))
      .map(versionOf);
    if (versoes.length > 0) resultado.push({ numero: pr.number, versoes });
  }
  return resultado;
}

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function versionOf(name) {
  return name.split('_')[0];
}

// Remove literais entre aspas simples ('...') antes das checagens estruturais.
//
// Por quê: DDL que aparece como TEXTO dentro de uma string era lido como DDL
// real. Caso concreto: a migration 20261208321000_event_trigger_revoga_anon.sql
// declara WHEN TAG IN ('CREATE TABLE', ...) dentro de um EXECUTE $e$...$e$ de
// CREATE EVENT TRIGGER; o gate via um CREATE TABLE ali e exigia
// ENABLE ROW LEVEL SECURITY de um arquivo que nao cria tabela nenhuma.
//
// O que continua valendo: DDL fora de string (inclusive dentro de DO $$ ... $$,
// que executa de verdade) segue exigindo RLS. Só literais sao ignorados.
function structuralView(sql) {
  return sql.replace(/'(?:[^']|'')*'/g, "''");
}

function stripComments(sql) {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter(line => {
      const trimmed = line.trim();
      return trimmed !== '' && !trimmed.startsWith('--');
    })
    .join('\n');
}

// --- Regras 1-3: estado atual do diretório -----------------------------------

const entries = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => entry.name)
  .sort();

const versions = new Map();
for (const name of entries) {
  if (!NAME_PATTERN.test(name)) {
    fail(
      `${MIGRATIONS_DIR}/${name}: nome fora do padrão '<versão numérica 8-14 dígitos>_<descrição>.sql'`
    );
    continue;
  }
  const version = versionOf(name);
  if (versions.has(version)) {
    fail(
      `${MIGRATIONS_DIR}/${name}: versão '${version}' duplicada (já usada por ${versions.get(version)})`
    );
  }
  versions.set(version, name);
}

for (const name of entries) {
  if (!name.endsWith('.sql')) continue;
  const bytes = readFileSync(join(MIGRATIONS_DIR, name));
  if (hasUtf8Bom(bytes)) {
    fail(
      `${MIGRATIONS_DIR}/${name}: começa com BOM UTF-8 — remova os 3 bytes iniciais ` +
        '(quebra replay por ferramenta de linha de comando e não aparece na revisão)'
    );
  }
  const sql = bytes.toString('utf8');
  if (stripComments(sql).trim() === '') {
    fail(`${MIGRATIONS_DIR}/${name}: migration vazia (apenas comentários/espaços)`);
  }
}

// --- Regras 4-6: arquivos novos no PR -----------------------------------------

const baseIndex = process.argv.indexOf('--base');
const baseRef = baseIndex >= 0 ? process.argv[baseIndex + 1] : null;

if (baseRef) {
  let diff;
  try {
    diff = git(['diff', '--name-status', '--find-renames', `${baseRef}...HEAD`]);
  } catch {
    fail(
      `não foi possível diffar contra '${baseRef}' — no CI use actions/checkout com fetch-depth: 0`
    );
  }

  if (diff) {
    let baseVersions = [];
    try {
      // `<ref>:<dir>` lista os filhos do diretório naquele ref (nomes crus,
      // sem prefixo de caminho); `-- <dir>` listaria a entrada do próprio dir.
      baseVersions = git(['ls-tree', '--name-only', `${baseRef}:${MIGRATIONS_DIR}`])
        .split('\n')
        .filter(name => NAME_PATTERN.test(name))
        .map(versionOf);
    } catch {
      warnings.push(
        `base '${baseRef}' não contém ${MIGRATIONS_DIR} — regra de versão crescente ignorada`
      );
    }
    const maxBaseVersion = baseVersions.reduce(
      (max, v) => (BigInt(v) > max ? BigInt(v) : max),
      0n
    );

    // Regra 8 (aviso): schema.sql tocado em algum lugar deste mesmo diff
    // (qualquer status — M, A, R —, não só nas migrations). O padrão evita
    // casar outro caminho que só contenha "supabase/schema.sql" como trecho.
    const SCHEMA_SQL_PATTERN = /(^|\t)supabase\/schema\.sql(\t|$)/m;
    const schemaSqlTouched = SCHEMA_SQL_PATTERN.test(diff);
    let addedMigration = null;
    // Regra 9: versões que ESTE PR declara (adicionadas ou renomeadas).
    const versoesDeclaradas = [];

    for (const line of diff.split('\n')) {
      const [status, ...paths] = line.split('\t');
      const code = status[0];
      const target = code === 'R' ? paths[1] : paths[0];

      if (
        code === 'A' &&
        target.startsWith(`${MIGRATIONS_DIR}/`) &&
        addedMigration === null
      ) {
        addedMigration = target;
      }

      if (code === 'R' && target.startsWith(`${MIGRATIONS_DIR}/`)) {
        const name = target.slice(MIGRATIONS_DIR.length + 1);
        if (!NAME_PATTERN.test(name)) {
          fail(
            `${target}: migration renomeada para nome fora do padrão '<versão numérica 8-14 dígitos>_<descrição>.sql'`
          );
        } else {
          versoesDeclaradas.push(versionOf(name));
        }
        continue;
      }

      if (code !== 'A' || !target.startsWith(`${MIGRATIONS_DIR}/`)) continue;
      if (!target.endsWith('.sql')) {
        fail(`${target}: arquivo não-.sql adicionado em ${MIGRATIONS_DIR}`);
        continue;
      }

      const name = target.slice(MIGRATIONS_DIR.length + 1);
      if (!NAME_PATTERN.test(name)) {
        // já reportado pelo scan do diretório; evita duplicar a mensagem
        continue;
      }

      const version = versionOf(name);
      versoesDeclaradas.push(version);
      if (BigInt(version) <= maxBaseVersion) {
        fail(
          `${target}: versão '${version}' não é estritamente maior que a maior versão da base ('${maxBaseVersion}')`
        );
      }

      const content = readFileSync(target, 'utf8');
      // Strip comments before structural checks to avoid false positives from
      // commented-out DDL (e.g. "-- CREATE TABLE example").
      const strippedContent = structuralView(stripComments(content));
      if (CREATE_TABLE.test(strippedContent) && !ENABLE_RLS.test(strippedContent)) {
        fail(`${target}: CREATE TABLE sem 'ENABLE ROW LEVEL SECURITY' no mesmo arquivo`);
      }
      if (!DESTRUCTIVE_EXEMPTION.test(content)) {
        for (const problem of findDestructiveWithoutScope(strippedContent)) {
          fail(`${target}: ${problem}`);
        }
      }
      for (const { pattern, label } of FORBIDDEN_LITERALS) {
        // Reset lastIndex before each test(): RegExp objects with the g flag
        // retain lastIndex state across calls, causing non-deterministic results
        // when reused across multiple files.
        pattern.lastIndex = 0;
        if (pattern.test(content)) {
          fail(`${target}: contém literal proibido (${label})`);
        }
      }
    }

    if (addedMigration !== null && !schemaSqlTouched) {
      warnings.push(
        `${addedMigration}: adiciona migration e este PR não toca supabase/schema.sql — ` +
          'schema.sql é a rede de segurança do schema (migrations não replayam) e fica ' +
          'mais um passo desatualizado; regenere-o por introspecção do banco de produção ' +
          'quando puder (Etapa 037, docs/qa/04-PLANO.md).'
      );
    }

    // --- Regra 9: colisão de versão contra os outros PRs abertos --------------
    if (versoesDeclaradas.length > 0) {
      const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
      const repo = process.env.GITHUB_REPOSITORY || '';
      const prAtual = numeroDoPrAtual();
      if (!token || !repo || prAtual === null) {
        warnings.push(
          'colisão de versão entre PRs abertos não verificada (precisa de GITHUB_TOKEN, ' +
            'GITHUB_REPOSITORY e número do PR — normal fora do CI de pull_request).'
        );
      } else {
        try {
          const prsAbertas = await versoesPorPrAberto(repo, token, prAtual);
          for (const problema of colisoesDeVersao(versoesDeclaradas, prsAbertas)) {
            fail(problema);
          }
        } catch (erro) {
          warnings.push(
            `colisão de versão entre PRs abertos não verificada — a API do GitHub falhou: ${erro.message}`
          );
        }
      }
    }
  }
} else {
  warnings.push(
    'sem --base <ref>: regras de arquivo novo (versão crescente, RLS, literais proibidos) não verificadas'
  );
}

// --- Resultado ----------------------------------------------------------------

for (const warning of warnings) {
  console.warn(`::warning::${warning}`);
}

if (errors.length > 0) {
  console.error('Gate de migrations REPROVADO:');
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

console.log(
  `Gate de migrations OK: ${entries.length} arquivos, ${versions.size} versões únicas` +
    (baseRef ? `, diff contra ${baseRef} verificado` : '')
);
