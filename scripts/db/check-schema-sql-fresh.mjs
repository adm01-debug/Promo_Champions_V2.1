#!/usr/bin/env node
/**
 * Etapa 037 - guarda da rede de seguranca do schema (docs/qa/04-PLANO.md).
 *
 * `supabase/schema.sql` e o unico artefato capaz de reconstruir o banco: as
 * migrations nao replayam (docs/agentes/replay-do-repo-261117.md) e o projeto
 * nao tem PITR. Ele so serve se for retrato fiel do banco vivo.
 *
 * Dois casos, de proposito:
 *
 * 1. O que esta sendo commitado. Se a PR mexe em migration, tem que mexer em
 *    schema.sql no mesmo commit. Regenerar e responsabilidade do autor, porque
 *    o CI nao tem credencial do banco.
 *
 * 2. O que ja esta no repo. Se o schema.sql esta em dia, ele descreve as 1052
 *    policies de producao; se ficou para tras, descreve menos. O inventario de
 *    producao (docs/estado/policies-snapshot.json) e o retrato do banco real:
 *    cada policy dele tem que aparecer no schema.sql. Policy nova em producao
 *    sem schema.sql regenerado reprova aqui, mesmo com o commit (1) limpo.
 *
 * O que NAO entra na conta: os schemas da plataforma Supabase (auth, storage,
 * realtime, cron, net, vault) e as extensoes. O schema.sql cobre public e
 * private e as policies de storage.objects/realtime/cron vivem fora deles.
 *
 * Baseline: as policies que ja estavam faltando quando a regra (2) entrou
 * (12/12/2026) ficam registradas em BASELINE e nao reprovam; so a policy
 * NOVA conta como regressao. Regenerar o schema.sql derruba o baseline para
 * zero sem precisar editar este arquivo.
 *
 * Uso no CI:  node scripts/db/check-schema-sql-fresh.mjs --base origin/main
 * Uso local:  node scripts/db/check-schema-sql-fresh.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { MARCADOR_SEM_DDL, avaliarIsencao } from './migration-ddl.mjs';

const SCHEMA = 'supabase/schema.sql';
const MIGRATIONS_DIR = 'supabase/migrations/';
const SNAPSHOT = 'docs/estado/policies-snapshot.json';

// Policies de producao que ja faltavam quando a regra (2) entrou. O gate
// compara nomes: so uma ausencia fora desta lista reprova.
const BASELINE_PATH = 'scripts/db/schema-sql-policies-baseline.json';

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i === -1 ? fallback : process.argv[i + 1];
}

function changedFiles(base) {
  // Compara contra o merge-base para nao pegar o que a base andou sozinha,
  // e contra o working tree para o guard valer antes do commit tambem.
  let from = base;
  try {
    from =
      execFileSync('git', ['merge-base', base, 'HEAD'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim() || base;
  } catch {
    // base sem merge-base (ex.: base == HEAD~1 num repo raso): usa ela direto.
  }
  const out = execFileSync('git', ['diff', '--name-only', from], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  // `git diff` nao enxerga arquivo novo ainda nao rastreado.
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  const files = new Set(
    [...out.split('\n'), ...untracked.split('\n')].map(l => l.trim()).filter(Boolean)
  );
  return [...files];
}

const base = arg('--base', null);

let files;
try {
  files = base ? changedFiles(base) : changedFiles('HEAD~1');
} catch (error) {
  console.error(
    `check-schema-sql-fresh: nao consegui calcular o diff contra ${base ?? 'HEAD~1'}: ${error.message}`
  );
  process.exit(2);
}

const tocouMigration = files.some(f => f.startsWith(MIGRATIONS_DIR));
const tocouSchema = files.includes(SCHEMA);

if (tocouMigration && !tocouSchema) {
  const migrations = files.filter(f => f.startsWith(MIGRATIONS_DIR));

  // Isencao: migration que so mexe em DADO (INSERT em allowlist, cron.schedule,
  // backfill) nao tem o que regenerar — o schema.sql sairia identico. Vale
  // apenas quando TODOS os arquivos de migration da PR trazem o marcador E a
  // conferencia estatica confirma que nao ha DDL. Arquivo que sumiu do disco
  // (migration apagada) nao pode ser conferido, entao nao isenta.
  const avaliacoes = migrations.map(caminho =>
    existsSync(caminho)
      ? avaliarIsencao(caminho, readFileSync(caminho, 'utf8'))
      : { isenta: false, motivo: `${caminho}: arquivo nao esta no disco para conferir.` }
  );
  if (avaliacoes.every(a => a.isenta)) {
    console.log(
      `check-schema-sql-fresh: ${migrations.length} migration(s) isenta(s) da regra (1) ` +
        `(marcador \`${MARCADOR_SEM_DDL}\` e nenhuma DDL encontrada):\n` +
        avaliacoes.map(a => `  - ${a.motivo}`).join('\n')
    );
  } else {
    console.error(
      [
        'check-schema-sql-fresh: FALHOU.',
        '',
        `Esta PR altera ${migrations.length} arquivo(s) em ${MIGRATIONS_DIR} e nao regenerou ${SCHEMA}.`,
        '',
        'Conferencia por arquivo:',
        ...avaliacoes.map(a => `  - ${a.motivo}`),
        '',
        'Por que importa: as migrations nao replayam e nao ha PITR. O schema.sql e a unica',
        'forma de reconstruir o banco; se ele fica para tras, a rede de seguranca e falsa.',
        '',
        'Como corrigir:',
        '  SUPABASE_ACCESS_TOKEN=<token do painel> npm run schema:regen',
        '  git add supabase/schema.sql',
        '',
        `Se a migration realmente nao muda estrutura (so dado, cron ou backfill), escreva a`,
        `linha \`${MARCADOR_SEM_DDL}\` nela: o gate confere e isenta.`,
      ].join('\n')
    );
    process.exit(1);
  }
}

// ---- regra (2): schema.sql cobre as policies de producao ----

let snapshot;
try {
  snapshot = JSON.parse(readFileSync(SNAPSHOT, 'utf8'));
} catch {
  console.log(`check-schema-sql-fresh: sem ${SNAPSHOT} para comparar, regra (2) pulada.`);
  process.exit(0);
}

const politicas = Array.isArray(snapshot)
  ? snapshot
  : (snapshot.policies ?? snapshot.items ?? snapshot.rows ?? []);
const relevantes = politicas.filter(
  p => ['public', 'private'].includes(p.schema) && p.nome
);

const schemaSql = readFileSync(SCHEMA, 'utf8');
const faltando = relevantes.filter(p => !schemaSql.includes(`POLICY "${p.nome}"`));

let baseline = [];
try {
  baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')).ausentes ?? [];
} catch {
  console.log(
    `check-schema-sql-fresh: sem ${BASELINE_PATH}, comparando todas as ausencias.`
  );
}
const aceitas = new Set(baseline.map(b => `${b.schema}.${b.tabela}.${b.nome}`));
const novas = faltando.filter(p => !aceitas.has(`${p.schema}.${p.tabela}.${p.nome}`));

if (novas.length === 0) {
  console.log(
    `check-schema-sql-fresh: ${faltando.length} policy(s) de producao ausentes do ${SCHEMA}, ` +
      `todas ja no baseline (${aceitas.size}); nenhuma nova.`
  );
  process.exit(0);
}

console.error(
  [
    'check-schema-sql-fresh: FALHOU.',
    '',
    `${faltando.length} policies de ${SNAPSHOT} nao estao em ${SCHEMA}, e ${novas.length} delas nao estao no baseline:`,
    'policy de producao entrou sem o schema.sql ser regenerado.',
    '',
    'Exemplos:',
    ...novas.slice(0, 40).map(p => `  - ${p.schema}.${p.tabela}: ${p.nome}`),
    '',
    'Como corrigir:',
    '  SUPABASE_ACCESS_TOKEN=<token do painel> npm run schema:regen',
    '  git add supabase/schema.sql',
    '',
    'Ou, se a policy foi removida de proposito em producao, atualize',
    `${SNAPSHOT} para refletir o banco e rode de novo.`,
  ].join('\n')
);
process.exit(1);
