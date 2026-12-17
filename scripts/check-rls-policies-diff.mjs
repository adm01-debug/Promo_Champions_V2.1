#!/usr/bin/env node
/**
 * Etapa 26 do plano (docs/execucao/STATUS_100_ETAPAS_2026-08-30.md:154):
 * "Comparar policies (roles, comando, permissiva/restritiva, USING/WITH CHECK
 * normalizados)" -> saida: "diff revisavel".
 *
 * O que faltava: nao existia nenhum artefato que permitisse ver, numa revisao,
 * o que mudou nas policies entre dois momentos do banco. policies.md e uma
 * foto; RLS_MATRIX.md e cobertura por tabela; nenhum dos dois e diff.
 *
 * Como funciona:
 *   --export   le o banco (via psql ou via URL HTTP de consulta) e escreve o
 *              snapshot normalizado em docs/estado/policies-snapshot.json.
 *              O formato e deterministico (chaves ordenadas, expressoes com
 *              espaco colapsado) para o diff do git ser legivel.
 *   (padrao)   compara o snapshot versionado com o banco atual e sai 1 quando
 *              ha divergencia. Usado como gate em PR: policy alterada no banco
 *              sem migration correspondente aparece aqui.
 *
 * Sem conexao (nem SUPABASE_DB_URL nem --snapshot), imprime skip e sai 0:
 * o gate nunca reprova por ausencia de credencial.
 *
 * Uso:
 *   scripts/check-rls-policies-diff.mjs --snapshot docs/estado/policies-snapshot.json
 *   SUPABASE_DB_URL=postgres://... scripts/check-rls-policies-diff.mjs --export
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SNAPSHOT = join(ROOT, 'docs/estado/policies-snapshot.json');

const args = process.argv.slice(2);
const doExport = args.includes('--export');
const snapshotPath = (() => {
  const i = args.indexOf('--snapshot');
  return i >= 0 ? args[i + 1] : SNAPSHOT;
})();

/** Uma linha por policy, com tudo que define o efeito real dela.
 * json_agg recebe a coluna da subquery: alias composto não resolve no ORDER BY. */
const QUERY = `
SELECT coalesce(json_agg(s.policy ORDER BY s.tabela, s.nome), '[]'::json)::text
FROM (
  SELECT json_build_object(
    'schema', schemaname,
    'tabela', tablename,
    'nome', policyname,
    'permissiva', permissive,
    'comando', cmd,
    'roles', (SELECT string_agg(r, ',' ORDER BY r) FROM unnest(roles) AS r),
    'using', regexp_replace(coalesce(qual, ''), '\\s+', ' ', 'g'),
    'with_check', regexp_replace(coalesce(with_check, ''), '\\s+', ' ', 'g')
  ) AS policy,
  tablename AS tabela,
  policyname AS nome
  FROM pg_policies
  WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
) s;
`;

function lerDoBanco() {
  const dbUrl = process.env.SUPABASE_DB_URL;
  if (!dbUrl) return null;
  const out = execFileSync('psql', [dbUrl, '-v', 'ON_ERROR_STOP=1', '-At', '-c', QUERY], {
    encoding: 'utf8',
  });
  return JSON.parse(out.trim());
}

export function chavePolicy(p) {
  return `${p.schema}.${p.tabela}.${p.nome}`;
}

/** Colapsa o espaco em branco do texto da expressao. O banco devolve a expressao
 * ja colapsada pela QUERY, mas o snapshot pode ter sido gravado por outro
 * gerador (o export do schema.sql grava o texto cru do pg_get_expr). Sem isso,
 * a mesma policy aparece como ALTERADA so porque uma linha virou tres. */
function achatar(valor) {
  return String(valor ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizar(policies) {
  const mapa = new Map();
  for (const p of policies) {
    mapa.set(chavePolicy(p), {
      ...p,
      using: achatar(p.using),
      with_check: achatar(p.with_check),
    });
  }
  return mapa;
}

export function diffPolicies(baseline, atual) {
  const a = normalizar(baseline);
  const b = normalizar(atual);
  const novas = [];
  const removidas = [];
  const alteradas = [];

  for (const [k, p] of b) {
    if (!a.has(k)) {
      novas.push(p);
      continue;
    }
    const antes = a.get(k);
    const campos = ['permissiva', 'comando', 'roles', 'using', 'with_check'];
    const mudou = campos.filter(c => (antes[c] ?? '') !== (p[c] ?? ''));
    if (mudou.length) alteradas.push({ policy: p, mudou, antes, depois: p });
  }
  for (const [k, p] of a) if (!b.has(k)) removidas.push(p);

  return { novas, removidas, alteradas };
}

function diff(baseline, atual) {
  return diffPolicies(baseline, atual);
}

function formatar(p) {
  return (
    p.schema +
    '.' +
    p.tabela +
    ' :: ' +
    p.nome +
    ' [' +
    p.comando +
    ', ' +
    p.permissiva +
    ']'
  );
}

function main() {
  const atual = lerDoBanco();

  if (!atual) {
    console.log(
      '::warning::check-rls-policies-diff: sem SUPABASE_DB_URL, diff de policies pulado.'
    );
    return 0;
  }

  if (doExport) {
    mkdirSync(dirname(snapshotPath), { recursive: true });
    writeFileSync(snapshotPath, JSON.stringify(atual, null, 2) + '\n', 'utf8');
    console.log(
      '[rls-diff] snapshot escrito: ' + atual.length + ' policies em ' + snapshotPath
    );
    return 0;
  }

  let baseline;
  try {
    baseline = JSON.parse(readFileSync(snapshotPath, 'utf8'));
  } catch {
    console.log(
      '::warning::check-rls-policies-diff: snapshot ausente em ' +
        snapshotPath +
        ' - rode --export. Gate pulado.'
    );
    return 0;
  }

  const { novas, removidas, alteradas } = diff(baseline, atual);

  if (!novas.length && !removidas.length && !alteradas.length) {
    console.log(
      '[rls-diff] ok - ' + atual.length + ' policies sem divergencia do snapshot.'
    );
    return 0;
  }

  console.error('[rls-diff] divergencia entre snapshot e banco atual:');
  for (const p of novas) console.error('  + NOVA      ' + formatar(p));
  for (const p of removidas) console.error('  - REMOVIDA  ' + formatar(p));
  for (const c of alteradas) {
    console.error(
      '  ~ ALTERADA  ' + formatar(c.policy) + ' (campos: ' + c.mudou.join(', ') + ')'
    );
    for (const campo of c.mudou) {
      console.error(
        '      ' +
          campo +
          ': "' +
          (c.antes[campo] ?? '') +
          '" -> "' +
          (c.depois[campo] ?? '') +
          '"'
      );
    }
  }
  console.error('');
  console.error('Cada linha acima tem que corresponder a uma migration neste PR.');
  console.error(
    'Se a mudanca ja esta em main, atualize o snapshot: --export e commite o arquivo.'
  );
  return 1;
}

// Guarda para o teste poder importar as funcoes puras sem executar o gate.
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  process.exit(main());
}
