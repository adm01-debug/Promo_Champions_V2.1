#!/usr/bin/env node
// Etapa 163 do plano de QA (docs/qa/04-PLANO.md:4091): reproduz a varredura das
// consultas sem `.limit()`/`.range()` em tabelas que crescem e classifica o risco.
//
// Uma consulta sem limite so corre risco quando:
//   - e LEITURA (insert/upsert/update/delete devolvem o que enviaram, nao o banco);
//   - a tabela passa (ou vai passar) do teto de ~1000 linhas do PostgREST;
//   - o filtro nao corta o resultado abaixo do teto: `.eq(`/`.in(` cortam por chave
//     ou pessoa; `.not(`/`.neq(`/`.gte(`/`.lte(`/`.or(` nao cortam o bastante.
//
// Volumes vem de scripts/qa/volumes-tabelas.json (medido por HEAD + count=exact no
// PostgREST; ver docs/qa/CONSULTAS-SEM-LIMITE.md). Tabela fora do arquivo = nao
// medida, e o documento manda medir antes de decidir.
//
// Uso: node scripts/qa/consultas-sem-limite.mjs [--md]
//   sem --md imprime so o resumo.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');
const VOLUMES = JSON.parse(
  readFileSync(join(ROOT, 'scripts/qa/volumes-tabelas.json'), 'utf8')
);

const TETO = 1000; // corte do PostgREST
const PERTO_DO_TETO = 700; // margem: cresce e trunca em semanas

function arquivos(dir) {
  const out = [];
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) {
      if (['node_modules', 'dist', 'coverage', '__tests__'].includes(nome)) continue;
      out.push(...arquivos(p));
    } else if (/\.(ts|tsx)$/.test(nome) && !/\.(test|spec)\./.test(nome)) {
      out.push(p);
    }
  }
  return out;
}

function fimDoStatement(texto, inicio) {
  let profundidade = 0;
  for (let i = inicio; i < texto.length; i += 1) {
    const c = texto[i];
    if ('([{'.includes(c)) profundidade += 1;
    else if (')]}'.includes(c)) profundidade -= 1;
    else if (c === ';' && profundidade <= 0) return i;
    else if (c === '\n' && profundidade <= 0) {
      let j = i + 1;
      while (j < texto.length && (texto[j] === ' ' || texto[j] === '\t')) j += 1;
      if (texto[j] === '\n') return i;
    }
  }
  return Math.min(inicio + 1500, texto.length);
}

// O comentario de `src/lib/supabase/parseRows.ts:11` cita `.from('tabela')` como exemplo:
// linha que comeca com `*` ou `//` e comentario, nao chama o cliente.
const FROM = /^\s*(?!\*|\/\/).*\.from\(\s*['"]([a-zA-Z0-9_]+)['"]\s*\)/gm;
const ESCRITA = /\.(insert|upsert|update|delete)\(/;
const PAGINADO = /\.(limit|range|csv|single|maybeSingle)\(|head:\s*true|count:/;
const FILTRO_ESTREITO = /\.(eq|in)\(/;
const FILTRA = /\.(not|neq|or|gte|lte|gt|lt|like|ilike|contains|filter)\(/;
const AGREGA = /\.(reduce|length|map|filter)\(|forEach\(|for \(const/;

const achados = [];
for (const arquivo of arquivos(SRC)) {
  const texto = readFileSync(arquivo, 'utf8');
  for (const m of texto.matchAll(FROM)) {
    const inicio = m.index + m[0].length - m[1].length - 3;
    const linhaDoMatch = texto.slice(0, m.index).split('\n').length;
    const conteudoDaLinha = texto.split('\n')[linhaDoMatch - 1].trimStart();
    if (conteudoDaLinha.startsWith('*') || conteudoDaLinha.startsWith('//')) continue;
    const fim = fimDoStatement(texto, inicio);
    const cadeia = texto.slice(inicio, fim);
    if (ESCRITA.test(cadeia) || PAGINADO.test(cadeia)) continue;
    achados.push({
      arquivo: relative(ROOT, arquivo).split(sep).join('/'),
      linha: texto.slice(0, m.index).split('\n').length,
      tabela: m[1],
      volume: VOLUMES[m[1]] ?? null,
      estreito: FILTRO_ESTREITO.test(cadeia),
      filtra: FILTRA.test(cadeia),
      agrega: AGREGA.test(texto.slice(fim, fim + 700)),
    });
  }
}

function classificar(a) {
  if (a.estreito) return 'A';
  if (a.volume === null) return 'D';
  if (a.volume > TETO) return 'B';
  if (a.volume >= PERTO_DO_TETO) return 'C';
  return 'A1';
}

for (const a of achados) {
  a.classe = classificar(a);
  a.corrigir = a.classe === 'B' || a.classe === 'C';
}

const ROTULO = {
  A: 'filtra por chave ou pessoa (eq/in) — o filtro corta abaixo do teto',
  A1: 'sem filtro estreito, mas a tabela esta longe do teto — backlog',
  B: 'le tabela acima de 1000 linhas sem filtro estreito — trunca hoje',
  C: 'le tabela entre 700 e 1000 linhas sem filtro estreito — trunca em semanas',
  D: 'tabela nao medida — medir antes de decidir',
};

const porClasse = achados.reduce((acc, a) => {
  acc[a.classe] = (acc[a.classe] ?? 0) + 1;
  return acc;
}, {});

console.log(`consultas sem limite em src/: ${achados.length}`);
for (const classe of ['A', 'A1', 'B', 'C', 'D']) {
  console.log(`  ${classe} (${porClasse[classe] ?? 0}): ${ROTULO[classe]}`);
}
console.log(`exigem correcao: ${achados.filter(a => a.corrigir).length}`);

if (process.argv.includes('--md')) {
  console.log('\n| Arquivo:linha | Tabela | Linhas | O que faz | Solucao |');
  console.log('|---|---|---:|---|---|');
  const ordem = [...achados].filter(a => a.corrigir);
  ordem.sort((x, y) => y.volume - x.volume || x.arquivo.localeCompare(y.arquivo));
  for (const a of ordem) {
    const oQue = `${a.agrega ? 'agrega' : 'lista'} ${a.filtra ? 'com filtro fraco' : 'sem filtro'}`;
    const solucao = a.agrega ? 'agregar no banco (RPC)' : 'paginar (fetchAllRows)';
    console.log(
      `| \`${a.arquivo}:${a.linha}\` | \`${a.tabela}\` | ${a.volume} | ${oQue} | ${solucao} |`
    );
  }
  const naoMedidas = [
    ...new Set(achados.filter(a => a.classe === 'D').map(a => a.tabela)),
  ].sort();
  console.log(
    `\ntabelas nao medidas (${naoMedidas.length}): ${naoMedidas.join(', ') || 'nenhuma'}`
  );
}
