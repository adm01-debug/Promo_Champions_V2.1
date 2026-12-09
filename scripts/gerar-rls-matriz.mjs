#!/usr/bin/env node
/**
 * QA-232 (achado A-43) — gera a secao efetiva de docs/RLS_MATRIX.md a partir
 * das policies vivas do banco.
 *
 * Por que gerar em vez de manter a mao: havia 1023 policies e nenhuma
 * verificacao. A matriz divergiu do banco sem que nada acusasse (A-43) e
 * revisao manual nao sobrevive a esse volume.
 *
 * Fonte: docs/contexto/supabase/policies.md, publicado pelo workflow
 * `contexto` a cada 10 min na branch `contexto` (snapshot do banco real).
 * Com SUPABASE_DB_URL disponivel, prefira regenerar o snapshot; este script
 * so transforma o snapshot em documento.
 *
 * O documento tem duas metades, de proposito:
 *   - intencao (quem DEVERIA ver o que) — escrita a mao, fica intacta;
 *   - efetivo (quem VE) — gerada, substituida a cada execucao.
 * A comparacao entre as duas e o que teria mostrado A-43.
 *
 * Uso:
 *   node scripts/gerar-rls-matriz.mjs            # reescreve a secao gerada
 *   node scripts/gerar-rls-matriz.mjs --check    # falha se estiver defasada
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const MATRIZ = join(ROOT, 'docs', 'RLS_MATRIX.md');
const SNAPSHOT = join(ROOT, 'docs', 'contexto', 'supabase', 'policies.md');
const CHECK = process.argv.includes('--check');

const MARCA_INICIO = '<!-- gerado:inicio — não edite à mão -->';
const MARCA_FIM = '<!-- gerado:fim -->';

function lerSnapshot() {
  if (existsSync(SNAPSHOT)) return readFileSync(SNAPSHOT, 'utf8');
  // Snapshot desatualizado na worktree e normal: ele vem da branch `contexto`.
  try {
    return execFileSync(
      'git',
      ['show', 'origin/contexto:docs/contexto/supabase/policies.md'],
      {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 64 * 1024 * 1024,
      }
    );
  } catch {
    return null;
  }
}

function linhasDePolicy(md) {
  const linhas = [];
  for (const linha of md.split('\n')) {
    if (
      !linha.startsWith('| public.') &&
      !linha.startsWith('| storage.') &&
      !linha.startsWith('| realtime.')
    ) {
      continue;
    }
    const c = linha
      .split('|')
      .slice(1, -1)
      .map(x => x.trim());
    if (c.length < 6) continue;
    linhas.push({
      tabela: c[0],
      policy: c[1],
      cmd: c[2],
      tipo: c[3],
      roles: c[4],
      using: c[5],
      check: c[6],
    });
  }
  return linhas;
}

// A intencao vive na tabela de risco do topo do documento: tabela -> quem
// deveria ver. A comparacao abaixo so cobre essas tabelas; o resto da matriz
// de intencao depende de decisao de negocio, nao de parsing.
function intencaoDeclarada(md) {
  const mapa = new Map();
  for (const linha of md.split('\n')) {
    const m = linha.match(/^\|\s*`([a-z0-9_]+)`\s*\|/);
    if (m) mapa.set(`public.${m[1]}`, true);
  }
  return mapa;
}

const snapshot = lerSnapshot();
if (!snapshot) {
  console.error(
    '[rls-matriz] snapshot ausente e origin/contexto inacessivel — rode `gh workflow run contexto.yml`'
  );
  process.exit(2);
}

const policies = linhasDePolicy(snapshot);
if (!policies.length) {
  console.error('[rls-matriz] nenhuma policy encontrada no snapshot');
  process.exit(2);
}

const porTabela = new Map();
for (const p of policies) {
  const k = p.tabela;
  if (!porTabela.has(k)) porTabela.set(k, []);
  porTabela.get(k).push(p);
}

const tabelas = [...porTabela.keys()].sort();

// Uma policy com USING `true` em SELECT para `authenticated` ou `public` e o
// padrao que A-43 descreve: a tabela parece protegida (tem policy) e nao esta.
function permissiva(p) {
  if (p.cmd !== 'SELECT' && p.cmd !== 'ALL') return false;
  const alvo = /authenticated|public/.test(p.roles);
  return alvo && /^`?\(?true\)?`?$/.test(p.using.trim());
}

const divergencias = [];
for (const t of tabelas) {
  const ps = porTabela.get(t);
  const abertas = ps.filter(permissiva);
  if (abertas.length) {
    divergencias.push(
      `- \`${t}\` — SELECT livre para \`${abertas[0].roles}\` (${abertas.map(x => `_${x.policy}_`).join(', ')})`
    );
  }
}

const matriz = readFileSync(MATRIZ, 'utf8');
const declaradas = intencaoDeclarada(matriz);
const semPolicy = [...declaradas.keys()].filter(t => !porTabela.has(t));

const gerado = [
  MARCA_INICIO,
  '',
  `Policies efetivas: **${policies.length}** em **${tabelas.length}** objetos (fonte: snapshot \`contexto\`).`,
  '',
  // Lista em vez de tabela: o Prettier realinha tabela markdown, e o arquivo
  // gerado voltaria defasado no `--check` a cada execucao.
  ...tabelas.map(t => {
    const ps = porTabela.get(t);
    const n = cmd => ps.filter(x => x.cmd === cmd).length;
    const partes = [
      n('SELECT') && `SELECT ${n('SELECT')}`,
      n('INSERT') && `INSERT ${n('INSERT')}`,
      n('UPDATE') && `UPDATE ${n('UPDATE')}`,
      n('DELETE') && `DELETE ${n('DELETE')}`,
      n('ALL') && `ALL ${n('ALL')}`,
    ].filter(Boolean);
    return `- \`${t}\` — ${ps.length} (${partes.join(' · ')})`;
  }),
  '',
  '### Divergências entre intenção e efetivo',
  '',
  `${divergencias.length ? divergencias.join('\n') : '_Nenhum SELECT livre para `authenticated`/`public` detectado._'}`,
  semPolicy.length
    ? `\n_Tabelas na tabela de risco sem policy no banco:_ ${semPolicy.map(t => `\`${t}\``).join(', ')}\n`
    : '',
  MARCA_FIM,
]
  .join('\n')
  .replace(/\n{2,}$/, '\n');

const i = matriz.indexOf(MARCA_INICIO);
const f = matriz.indexOf(MARCA_FIM);
let novo;
if (i >= 0 && f > i) {
  // Consome o "\n" final do marcador: sem isso, o branco que o Prettier deixa
  // depois dele sobrevive a cada execucao e o arquivo cresce.
  const cauda = matriz.slice(f + MARCA_FIM.length).replace(/^\n/, '');
  novo = matriz.slice(0, i) + gerado + '\n' + cauda;
} else {
  novo = matriz.trimEnd() + '\n\n' + gerado + '\n';
}

if (CHECK) {
  if (novo !== matriz) {
    console.error(
      '[rls-matriz] defasada — rode `node scripts/gerar-rls-matriz.mjs` e commite'
    );
    process.exit(1);
  }
  console.log('[rls-matriz] ok — secao gerada em dia');
  process.exit(0);
}

writeFileSync(MATRIZ, novo, 'utf8');
console.log(
  `[rls-matriz] ${policies.length} policies, ${tabelas.length} objetos, ` +
    `${divergencias.length} divergencia(s), ${semPolicy.length} tabela(s) declarada(s) sem policy`
);
