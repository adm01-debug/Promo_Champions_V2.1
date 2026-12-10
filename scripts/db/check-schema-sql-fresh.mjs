#!/usr/bin/env node
/**
 * Etapa 037 - guarda da rede de seguranca do schema (docs/qa/04-PLANO.md).
 *
 * `supabase/schema.sql` e o unico artefato capaz de reconstruir o banco: as
 * migrations nao replayam (docs/agentes/replay-do-repo-261117.md) e o projeto
 * nao tem PITR. Ele so serve se for retrato fiel do banco vivo.
 *
 * A regra: se a PR mexe em migration OU em schema.sql, tem que mexer nos dois.
 * Migration nova sem schema.sql regenerado = o arquivo envelhece em silencio,
 * que e exatamente o defeito que a etapa 037 corrigiu.
 *
 * Uso no CI:  node scripts/db/check-schema-sql-fresh.mjs --base origin/main
 * Uso local:  node scripts/db/check-schema-sql-fresh.mjs
 */
import { execFileSync } from "node:child_process";

const SCHEMA = "supabase/schema.sql";
const MIGRATIONS_DIR = "supabase/migrations/";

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
      execFileSync("git", ["merge-base", base, "HEAD"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim() || base;
  } catch {
    // base sem merge-base (ex.: base == HEAD~1 num repo raso): usa ela direto.
  }
  const out = execFileSync("git", ["diff", "--name-only", from], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  // `git diff` nao enxerga arquivo novo ainda nao rastreado.
  const untracked = execFileSync("git", ["ls-files", "--others", "--exclude-standard"], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  const files = new Set(
    [...out.split("\n"), ...untracked.split("\n")].map((l) => l.trim()).filter(Boolean),
  );
  return [...files];
}

const base = arg("--base", null);

let files;
try {
  files = base ? changedFiles(base) : changedFiles("HEAD~1");
} catch (error) {
  console.error(
    `check-schema-sql-fresh: nao consegui calcular o diff contra ${base ?? "HEAD~1"}: ${error.message}`,
  );
  process.exit(2);
}

const tocouMigration = files.some((f) => f.startsWith(MIGRATIONS_DIR));
const tocouSchema = files.includes(SCHEMA);

if (!tocouMigration) {
  console.log(`check-schema-sql-fresh: sem migration no diff (${base ?? "HEAD~1"}), nada a fazer.`);
  process.exit(0);
}

if (tocouSchema) {
  console.log(`check-schema-sql-fresh: migration + ${SCHEMA} regenerados juntos. ok.`);
  process.exit(0);
}

const migrations = files.filter((f) => f.startsWith(MIGRATIONS_DIR));
console.error(
  [
    "check-schema-sql-fresh: FALHOU.",
    "",
    `Esta PR altera ${migrations.length} arquivo(s) em ${MIGRATIONS_DIR} e nao regenerou ${SCHEMA}.`,
    "",
    "Por que importa: as migrations nao replayam e nao ha PITR. O schema.sql e a unica",
    "forma de reconstruir o banco; se ele fica para tras, a rede de seguranca e falsa.",
    "",
    "Como corrigir:",
    "  SUPABASE_ACCESS_TOKEN=<token do painel> npm run schema:regen",
    "  git add supabase/schema.sql",
    "",
    "Arquivos de migration nesta PR:",
    ...migrations.map((m) => `  - ${m}`),
  ].join("\n"),
);
process.exit(1);