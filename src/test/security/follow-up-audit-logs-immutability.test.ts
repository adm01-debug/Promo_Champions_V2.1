/**
 * Teste de segurança: o log de auditoria de follow-up é imutável fora de
 * `status` e `retry_count`.
 *
 * A migration 20261128120000 reabriu o UPDATE da tabela para admin/gestor só
 * para destravar "marcar como enviado / retentativa", mas sem restringir
 * coluna: a policy valida apenas `is_admin_or_manager(auth.uid())`, então um
 * gestor podia reescrever autor (`user_id`), horário (`created_at`) e conteúdo
 * (`action_type`, `details`) de qualquer registro.
 *
 * Aqui reproduzimos as migrations em ordem de nome e verificamos o estado
 * final: (1) `authenticated` não tem UPDATE amplo na tabela, só nas duas
 * colunas do fluxo; (2) existe trigger BEFORE UPDATE de guarda viva; (3) a
 * função da guarda recusa qualquer alteração nas colunas de autoria, horário
 * e conteúdo.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.resolve(__dirname, '../../../supabase/migrations');

const TABELA = String.raw`(?:public\.)?follow_up_audit_logs`;

/** Colunas que nunca podem ser reescritas por quem entra pela API. */
const COLUNAS_IMUTAVEIS = [
  'sale_id',
  'user_id',
  'action_type',
  'details',
  'created_at',
] as const;

function stripComments(sql: string): string {
  return sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
}

function migrationsEmOrdem(): { file: string; sql: string }[] {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort()
    .map(file => ({
      file,
      sql: fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'),
    }));
}

/** Statements (texto entre ';') de todas as migrations, sem comentários. */
function statements(): string[] {
  return migrationsEmOrdem().flatMap(({ sql }) =>
    stripComments(sql)
      .split(';')
      .map(s => s.trim())
      .filter(Boolean)
  );
}

/** Replay dos privilégios de UPDATE de `authenticated` na tabela. */
function updateAmploParaAuthenticated(): boolean {
  const GRANT = new RegExp(
    String.raw`^GRANT\s+([\s\S]*?)\s+ON\s+(?:TABLE\s+)?${TABELA}\s+TO\s+([\s\S]*)$`,
    'i'
  );
  const REVOKE = new RegExp(
    String.raw`^REVOKE\s+([\s\S]*?)\s+ON\s+(?:TABLE\s+)?${TABELA}\s+FROM\s+([\s\S]*)$`,
    'i'
  );
  let amplo = false;
  for (const stmt of statements()) {
    const grant = GRANT.exec(stmt);
    if (grant && /\bauthenticated\b/i.test(grant[2]!)) {
      // UPDATE sem lista de colunas = privilégio amplo; UPDATE (col, ...) = restrito.
      if (/\b(?:ALL|UPDATE)\b(?!\s*\()/i.test(grant[1]!)) amplo = true;
      continue;
    }
    const revoke = REVOKE.exec(stmt);
    if (revoke && /\bauthenticated\b/i.test(revoke[2]!)) {
      if (/\b(?:ALL|UPDATE)\b/i.test(revoke[1]!)) amplo = false;
    }
  }
  return amplo;
}

/** Replay dos triggers da tabela: nome → definição. */
function triggersVivos(): Map<string, string> {
  const CREATE = new RegExp(
    String.raw`^CREATE\s+(?:OR\s+REPLACE\s+)?TRIGGER\s+"?(\w+)"?\s+([\s\S]*?\bON\s+${TABELA}\b[\s\S]*)$`,
    'i'
  );
  const DROP = new RegExp(
    String.raw`^DROP\s+TRIGGER(?:\s+IF\s+EXISTS)?\s+"?(\w+)"?\s+ON\s+${TABELA}\b`,
    'i'
  );
  const vivos = new Map<string, string>();
  for (const stmt of statements()) {
    const drop = DROP.exec(stmt);
    if (drop) {
      vivos.delete(drop[1]!);
      continue;
    }
    const create = CREATE.exec(stmt);
    if (create) vivos.set(create[1]!, create[2]!);
  }
  return vivos;
}

/** Corpo da última definição da função de guarda, se existir. */
function corpoDaGuarda(nome: string): string | null {
  let corpo: string | null = null;
  const re = new RegExp(
    String.raw`CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+[\w.]*\b${nome}\s*\(\s*\)[\s\S]*?AS\s+\$(\w*)\$([\s\S]*?)\$\1\$`,
    'gi'
  );
  for (const { sql } of migrationsEmOrdem()) {
    for (const m of sql.matchAll(re)) corpo = m[2]!;
  }
  return corpo;
}

describe('follow_up_audit_logs — autoria, horário e conteúdo imutáveis', () => {
  it('authenticated não tem mais UPDATE amplo na tabela', () => {
    expect(updateAmploParaAuthenticated()).toBe(false);
  });

  it('authenticated só recebe UPDATE em status e retry_count', () => {
    const colunas = statements()
      .filter(s =>
        new RegExp(
          String.raw`^GRANT\s+UPDATE\s*\([^)]*\)\s+ON\s+(?:TABLE\s+)?${TABELA}\s+TO\s+[\s\S]*\bauthenticated\b`,
          'i'
        ).test(s)
      )
      .flatMap(s =>
        (/\(([^)]*)\)/.exec(s)?.[1] ?? '').split(',').map(c => c.trim().toLowerCase())
      );
    expect(colunas.sort()).toEqual(['retry_count', 'status']);
  });

  it('existe trigger BEFORE UPDATE de guarda viva na tabela', () => {
    const guardas = [...triggersVivos()].filter(([, def]) =>
      /\bBEFORE\s+UPDATE\b/i.test(def)
    );
    expect(guardas.length).toBeGreaterThan(0);
  });

  it('a guarda recusa alteração de autoria, horário e conteúdo', () => {
    const guarda = [...triggersVivos()].find(([, def]) =>
      /\bBEFORE\s+UPDATE\b/i.test(def)
    );
    expect(guarda, 'nenhuma trigger BEFORE UPDATE viva na tabela').toBeDefined();

    const funcao = /EXECUTE\s+(?:FUNCTION|PROCEDURE)\s+[\w.]*?(\w+)\s*\(/i.exec(
      guarda![1]
    )?.[1];
    expect(funcao, 'trigger sem função identificável').toBeTruthy();

    const corpo = corpoDaGuarda(funcao!);
    expect(corpo, `corpo de ${funcao} não encontrado nas migrations`).toBeTruthy();

    for (const coluna of COLUNAS_IMUTAVEIS) {
      expect(corpo!, `guarda não protege ${coluna}`).toMatch(
        new RegExp(
          String.raw`NEW\.${coluna}\s+IS\s+DISTINCT\s+FROM\s+OLD\.${coluna}`,
          'i'
        )
      );
    }
    expect(corpo!, 'guarda não rejeita a escrita').toMatch(/RAISE\s+EXCEPTION/i);
  });
});
