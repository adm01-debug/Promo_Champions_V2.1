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
//   9. Migration nova não pode usar versão que uma PR ABERTA já ocupa.
//      A regra 2 não cobre isso: ela compara só os arquivos presentes na
//      árvore (base + este PR), então duas PRs abertas podem escolher a mesma
//      versão sem que nenhuma veja a outra — aconteceu três vezes em
//      2026-12-18 (#1591×#1665, #1592×#1668, #1653×#1658). O estrago não é
//      cosmético: `apply-migration.yml` confere o ledger
//      `supabase_migrations.schema_migrations` e não reaplica versão já
//      registrada, então a segunda a ser mergeada é PULADA SEM ERRO — CI
//      verde, PR mergeada, DDL nunca aplicada em produção.
//      Precisa de GITHUB_TOKEN + GITHUB_REPOSITORY (uma consulta GraphQL
//      paginada, não uma chamada por PR, para não estourar o limite de taxa).
//      Sem token, ou se a consulta falhar, vira ::warning:: e o gate segue:
//      um gate que depende de rede não pode reprovar PR por instabilidade de
//      rede.
//
// Renomeações (status R no diff) só validam o novo nome — não introduzem
// SQL novo, então as regras 4-8 não se aplicam.
//
// Uso:
//   node scripts/check-migrations.mjs                  # invariantes do diretório
//   node scripts/check-migrations.mjs --base origin/main   # + regras de arquivo novo

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const MIGRATIONS_DIR = 'supabase/migrations';
// Mantido em sincronia com o filtro do job `Repo vs supabase_migrations`
// (.github/workflows/migrations-drift.yml), que j? usa este arquivo.
const LEDGER_DE_VERSOES_LEGADAS = 'scripts/db-audit/legacy-ledger-versions.txt';
// Versões já registradas em produção cujo ARQUIVO só chegou ao repositório
// depois, com número menor que a maior versão aplicada (as 5 da #1923 e as 2
// da #1929). Aceitas pela regra 4 só quando versão E sha256 batem.
const LISTA_DE_VERSOES_JA_APLICADAS = 'scripts/db-audit/versoes-ja-aplicadas.json';
const NAME_PATTERN = /^\d{8,14}_.*\.sql$/;
const CREATE_TABLE = /\bCREATE\s+TABLE\b/i;
const ENABLE_RLS = /\bENABLE\s+ROW\s+LEVEL\s+SECURITY\b/i;
const FORBIDDEN_LITERALS = [
  { pattern: /[a-z0-9-]+\.supabase\.co/gi, label: 'URL *.supabase.co' },
  { pattern: /eyJhbGci[A-Za-z0-9_-]*/g, label: "token JWT (prefixo 'eyJhbGci')" },
];
const DESTRUCTIVE_EXEMPTION = /DELETE\/TRUNCATE SEM WHERE: INTENCIONAL/;

// Regra 9 (parte pura, testável sem rede): dadas as versões que ESTE PR
// adiciona e a lista de migrations de cada PR aberta, devolve uma mensagem por
// colisão encontrada.
//
// `migrationsPorPr` é [{ numero, paths: [...] }] com os caminhos completos de
// supabase/migrations/ de cada PR aberta. O próprio PR deve ser excluído pelo
// chamador (ou vem como `numero` igual a `prAtual`, e aqui é ignorado).
//
// `identicas` traz as chaves `<numero>:<path>` das PRs que carregam o MESMO
// arquivo, byte a byte (ver copiasIdenticas). Não é colisão: é a mesma DDL em
// uma entrega que junta outras, e pular a segunda não perde nada.
export function colisoesDeVersaoNaFila(
  versoesDestePr,
  migrationsPorPr,
  prAtual,
  identicas = new Set(),
) {
  const problemas = [];
  for (const { numero, paths } of migrationsPorPr) {
    if (prAtual !== undefined && prAtual !== null && Number(numero) === Number(prAtual)) continue;
    for (const path of paths) {
      if (!path.startsWith(`${MIGRATIONS_DIR}/`)) continue;
      const nome = path.slice(MIGRATIONS_DIR.length + 1);
      if (!NAME_PATTERN.test(nome)) continue;
      const versao = nome.slice(0, nome.indexOf('_'));
      const minha = versoesDestePr.get(versao);
      if (minha === undefined) continue;
      if (nome === minha && identicas.has(`${numero}:${path}`)) continue;
      problemas.push(
        `${MIGRATIONS_DIR}/${minha}: versão '${versao}' já está ocupada pela PR aberta #${numero} ` +
          `(${nome}) — o ledger supabase_migrations.schema_migrations registra cada versão uma ` +
          'vez só, então a segunda a ser mergeada seria PULADA EM SILÊNCIO em produção. ' +
          'Renomeie para uma versão livre.',
      );
    }
  }
  return problemas;
}

// Regra 9: quais arquivos de outras PRs são cópia exata do que este PR traz.
// Compara o hash do blob do git (o mesmo do `git hash-object`), então um espaço
// de diferença já deixa de ser cópia. Resposta ruim da API ou rede fora = não é
// cópia: a dúvida continua reprovando, e a lista de colisões já lida segue valendo.
export async function copiasIdenticas(
  versoesDestePr,
  migrationsPorPr,
  prAtual,
  { repoSlug, token, hashLocal, fetchImpl = fetch },
) {
  const identicas = new Set();
  for (const { numero, paths, head } of migrationsPorPr) {
    if (Number(numero) === Number(prAtual) || !head) continue;
    for (const path of paths) {
      const nome = path.slice(MIGRATIONS_DIR.length + 1);
      if (!path.startsWith(`${MIGRATIONS_DIR}/`) || !NAME_PATTERN.test(nome)) continue;
      if (versoesDestePr.get(nome.slice(0, nome.indexOf('_'))) !== nome) continue;
      try {
        const resposta = await fetchImpl(
          `https://api.github.com/repos/${repoSlug}/contents/${path}?ref=${head}`,
          { headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'check-migrations-gate' } },
        );
        if (!resposta.ok) continue;
        const { sha } = await resposta.json();
        if (sha && sha === hashLocal(path)) identicas.add(`${numero}:${path}`);
      } catch {
        continue;
      }
    }
  }
  return identicas;
}

// Regra 9 (parte de rede): lista as migrations de cada PR aberta.
//
// Uma consulta GraphQL paginada em vez de uma chamada REST por PR: com ~60 PRs
// abertas seriam ~60 requisições por rodada de CI, e várias rodadas em paralelo
// estourariam o limite de taxa. GraphQL resolve em 1 a 2 requisições.
export async function migrationsDasPrsAbertas(repoSlug, token, fetchImpl = fetch) {
  const [owner, name] = repoSlug.split('/');
  const query = `query($owner:String!,$name:String!,$cursor:String){
  repository(owner:$owner,name:$name){
    pullRequests(states:OPEN,first:50,after:$cursor){
      pageInfo{hasNextPage endCursor}
      nodes{ number headRefOid files(first:100){nodes{path}} }
    }
  }
}`;
  const resultado = [];
  let cursor = null;
  for (let pagina = 0; pagina < 10; pagina += 1) {
    const resposta = await fetchImpl('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'check-migrations-gate',
      },
      body: JSON.stringify({ query, variables: { owner, name, cursor } }),
    });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const corpo = await resposta.json();
    if (corpo.errors) throw new Error(corpo.errors.map((e) => e.message).join('; '));
    const pr = corpo?.data?.repository?.pullRequests;
    if (!pr) throw new Error('resposta sem repository.pullRequests');
    for (const no of pr.nodes ?? []) {
      resultado.push({
        numero: no.number,
        head: no.headRefOid,
        paths: (no.files?.nodes ?? []).map((f) => f.path),
      });
    }
    if (!pr.pageInfo?.hasNextPage) return resultado;
    cursor = pr.pageInfo.endCursor;
  }
  return resultado;
}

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
      problems.push("TRUNCATE (limpa a tabela inteira, não aceita WHERE)");
    }
    if (/\bDELETE\s+FROM\b/i.test(statement) && !/\bWHERE\b/i.test(statement)) {
      problems.push('DELETE FROM sem WHERE');
    }
  }
  return problems;
}

const errors = [];
const warnings = [];

// Regra 4-bis: versão menor que a maior da base só passa quando a versão E o
// sha256 do arquivo constam de scripts/db-audit/versoes-ja-aplicadas.json. A
// lista do ledger legado (legacy-ledger-versions.txt) aceita só pela versão —
// qualquer SQL com aquele número passava. Aqui o conteúdo também é conferido,
// e versão fora da lista reprova.
//
// `entradas` é [{ versao, sha256, motivo }]; `arquivos` é [{ path, versao, sha256 }].
// Devolve uma mensagem por recusa.
export function versoesJaAplicadasForaDeLista(entradas, arquivos, maxBaseVersion) {
  const porVersao = new Map();
  for (const entrada of entradas) {
    if (!entrada || typeof entrada.versao !== 'string' || typeof entrada.sha256 !== 'string') {
      continue;
    }
    porVersao.set(entrada.versao, entrada.sha256.toLowerCase());
  }
  const recusas = [];
  for (const { path, versao, sha256 } of arquivos) {
    if (BigInt(versao) > BigInt(maxBaseVersion)) continue;
    const esperado = porVersao.get(versao);
    if (esperado === undefined) {
      recusas.push(
        `${path}: versão '${versao}' é menor que a maior versão da base ('${maxBaseVersion}') e não consta de ${LISTA_DE_VERSOES_JA_APLICADAS}`,
      );
      continue;
    }
    if (esperado !== sha256.toLowerCase()) {
      recusas.push(
        `${path}: versão '${versao}' está em ${LISTA_DE_VERSOES_JA_APLICADAS} mas o conteúdo é diferente do registrado (sha256 ${sha256.toLowerCase()} ≠ ${esperado}) — versão já aplicada não aceita SQL novo`,
      );
    }
  }
  return recusas;
}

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
    .filter((line) => {
      const trimmed = line.trim();
      return trimmed !== '' && !trimmed.startsWith('--');
    })
    .join('\n');
}

// --- Regras 1-3: estado atual do diretório -----------------------------------

const entries = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name)
  .sort();

const versions = new Map();
for (const name of entries) {
  if (!NAME_PATTERN.test(name)) {
    fail(
      `${MIGRATIONS_DIR}/${name}: nome fora do padrão '<versão numérica 8-14 dígitos>_<descrição>.sql'`,
    );
    continue;
  }
  const version = versionOf(name);
  if (versions.has(version)) {
    fail(
      `${MIGRATIONS_DIR}/${name}: versão '${version}' duplicada (já usada por ${versions.get(version)})`,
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
        '(quebra replay por ferramenta de linha de comando e não aparece na revisão)',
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
      `não foi possível diffar contra '${baseRef}' — no CI use actions/checkout com fetch-depth: 0`,
    );
  }

  if (diff) {
    let baseVersions = [];
    try {
      // `<ref>:<dir>` lista os filhos do diretório naquele ref (nomes crus,
      // sem prefixo de caminho); `-- <dir>` listaria a entrada do próprio dir.
      baseVersions = git(['ls-tree', '--name-only', `${baseRef}:${MIGRATIONS_DIR}`])
        .split('\n')
        .filter((name) => NAME_PATTERN.test(name))
        .map(versionOf);
    } catch {
      warnings.push(
        `base '${baseRef}' não contém ${MIGRATIONS_DIR} — regra de versão crescente ignorada`,
      );
    }
    const maxBaseVersion = baseVersions.reduce(
      (max, v) => (BigInt(v) > max ? BigInt(v) : max),
      0n,
    );

    // Vers?es registradas como legadas aplicadas em produ??o sem arquivo na base
    // (scripts/db-audit/legacy-ledger-versions.txt). Quando uma PR traz de volta o
    // ARQUIVO de uma delas, ele ? reconstru??o hist?rica: a vers?o j? est? no ledger
    // supabase_migrations.schema_migrations, ent?o n?o h? risco de colis?o nem de
    // reaplica??o, e a regra de vers?o crescente (que existe para garantir ordem de
    // aplica??o em banco novo) n?o se aplica ? vers?o j? consumida.
    const versoesLegadas = new Set();
    try {
      for (const linha of readFileSync(LEDGER_DE_VERSOES_LEGADAS, 'utf8').split('\n')) {
        const limpa = linha.split('#')[0].trim();
        if (/^\d{8,14}$/.test(limpa)) versoesLegadas.add(limpa);
      }
    } catch {
      warnings.push(
        `n?o foi poss?vel ler ${LEDGER_DE_VERSOES_LEGADAS} ? migrations legadas ser?o tratadas como novas`,
      );
    }

    let versoesJaAplicadas = [];
    try {
      const cru = JSON.parse(readFileSync(LISTA_DE_VERSOES_JA_APLICADAS, 'utf8'));
      versoesJaAplicadas = Array.isArray(cru) ? cru : [];
    } catch {
      warnings.push(
        `n?o foi poss?vel ler ${LISTA_DE_VERSOES_JA_APLICADAS} ? vers?es menores que a maior da base ser?o recusadas`,
      );
    }

    // Regra 8 (aviso): schema.sql tocado em algum lugar deste mesmo diff
    // (qualquer status — M, A, R —, não só nas migrations). O padrão evita
    // casar outro caminho que só contenha "supabase/schema.sql" como trecho.
    const SCHEMA_SQL_PATTERN = /(^|\t)supabase\/schema\.sql(\t|$)/m;
    const schemaSqlTouched = SCHEMA_SQL_PATTERN.test(diff);
    let addedMigration = null;
    // Regra 9: versão -> nome do arquivo, para todas as migrations que este PR
    // adiciona (não só a primeira, ao contrário de addedMigration).
    const versoesAdicionadas = new Map();

    for (const line of diff.split('\n')) {
      const [status, ...paths] = line.split('\t');
      const code = status[0];
      const target = code === 'R' ? paths[1] : paths[0];

      if (code === 'A' && target.startsWith(`${MIGRATIONS_DIR}/`) && addedMigration === null) {
        addedMigration = target;
      }

      if (code === 'R' && target.startsWith(`${MIGRATIONS_DIR}/`)) {
        const name = target.slice(MIGRATIONS_DIR.length + 1);
        if (!NAME_PATTERN.test(name)) {
          fail(
            `${target}: migration renomeada para nome fora do padrão '<versão numérica 8-14 dígitos>_<descrição>.sql'`,
          );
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
      versoesAdicionadas.set(version, name);
      const content = readFileSync(target, 'utf8');
      // Strip comments before structural checks to avoid false positives from
      // commented-out DDL (e.g. "-- CREATE TABLE example").
      const strippedContent = structuralView(stripComments(content));
      if (BigInt(version) <= maxBaseVersion && !versoesLegadas.has(version)) {
        const sha256 = createHash('sha256').update(content, 'utf8').digest('hex');
        for (const recusa of versoesJaAplicadasForaDeLista(
          versoesJaAplicadas,
          [{ path: target, versao: version, sha256 }],
          maxBaseVersion.toString(),
        )) {
          fail(recusa);
        }
      }
      if (CREATE_TABLE.test(strippedContent) && !ENABLE_RLS.test(strippedContent)) {
        fail(
          `${target}: CREATE TABLE sem 'ENABLE ROW LEVEL SECURITY' no mesmo arquivo`,
        );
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

    // --- Regra 9: colisão de versão com a fila de PRs abertas ----------------
    //
    // Por que não basta a regra 2: ela compara só os arquivos presentes na
    // árvore (base + este PR). Duas PRs abertas podem escolher a MESMA versão
    // sem que nenhuma das duas veja a outra, e as duas passam. Aconteceu três
    // vezes em 2026-12-18 (#1591×#1665, #1592×#1668, #1653×#1658).
    //
    // Por que é grave: `apply-migration.yml` confere o ledger
    // `supabase_migrations.schema_migrations` e não reaplica versão já
    // registrada. A segunda a ser mergeada é pulada SEM ERRO — CI verde, PR
    // mergeada, e a DDL nunca chega em produção.
    //
    // Esta regra precisa da API do GitHub. Sem token (rodada local) ou se a
    // consulta falhar, vira AVISO: um gate que depende de rede não pode
    // reprovar PR por instabilidade de rede.
    if (versoesAdicionadas.size > 0) {
      const repoSlug = process.env.GITHUB_REPOSITORY;
      const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
      if (!repoSlug || !token) {
        warnings.push(
          'regra 9 (colisão de versão com PRs abertas) não verificada: sem GITHUB_REPOSITORY/' +
            'GITHUB_TOKEN — esperado em rodada local, mas no CI significa que o job não recebeu ' +
            'o token e a regra está desligada.',
        );
      } else {
        // refs/pull/<n>/merge -> <n>; fora de PR fica indefinido e nada é excluído.
        const prAtual = /refs\/pull\/(\d+)\//.exec(process.env.GITHUB_REF ?? '')?.[1];
        try {
          const migrationsPorPr = await migrationsDasPrsAbertas(repoSlug, token);
          const identicas = await copiasIdenticas(versoesAdicionadas, migrationsPorPr, prAtual, {
            repoSlug,
            token,
            hashLocal: (path) => git(['hash-object', path]).trim(),
          });
          for (const copia of identicas) {
            warnings.push(`regra 9: a PR aberta #${copia.replace(':', ' traz cópia idêntica de ')}`);
          }
          for (const problema of colisoesDeVersaoNaFila(
            versoesAdicionadas,
            migrationsPorPr,
            prAtual,
            identicas,
          )) {
            fail(problema);
          }
        } catch (erro) {
          warnings.push(
            `regra 9 (colisão de versão com PRs abertas) não verificada: a consulta à API do ` +
              `GitHub falhou (${erro.message}). Não reprova por isso.`,
          );
        }
      }
    }

    if (addedMigration !== null && !schemaSqlTouched) {
      warnings.push(
        `${addedMigration}: adiciona migration e este PR não toca supabase/schema.sql — ` +
          'schema.sql é a rede de segurança do schema (migrations não replayam) e fica ' +
          'mais um passo desatualizado; regenere-o por introspecção do banco de produção ' +
          'quando puder (Etapa 037, docs/qa/04-PLANO.md).',
      );
    }
  }
} else {
  warnings.push(
    'sem --base <ref>: regras de arquivo novo (versão crescente, RLS, literais proibidos) não verificadas',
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
    (baseRef ? `, diff contra ${baseRef} verificado` : ''),
);
