import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Guard-rail: elemento que NÃO é `<button>` mas tem `onClick` precisa ser
 * alcançável e acionável por teclado.
 *
 * `onClick` num `<div>` só responde a mouse: quem navega por teclado não
 * alcança (sem `tabIndex`), não sabe que é acionável (sem `role`) e não
 * consegue ativar (sem handler de tecla). Medido em 01/12/2026: 24 elementos
 * assim — selecionar lead, abrir notificação, escolher negócio na tabela de
 * cobertura. `propsClicavel` (src/lib/a11y/clicavel.ts) resolve os três.
 *
 * DUAS exclusões, as duas deliberadas:
 *
 * 1. ESCUDO DE PROPAGAÇÃO — `onClick={stop}` ou
 *    `onClick={e => e.stopPropagation()}` não é um acionável: existe para o
 *    clique NÃO subir até o cartão em volta. Pôr `role="button"`/`tabIndex`
 *    nele criaria um botão falso na ordem de tabulação. São 4 no app.
 *
 * 2. DECORAÇÃO — escape explícito `// clicavel-safe: <razão>` no comentário
 *    acima do elemento. Usado em MetasAtividades, onde o clique só solta um
 *    emoji na posição do mouse: efeito visual sem equivalente por teclado.
 */
const TAGS = ['div', 'li', 'tr', 'td', 'span', 'article', 'section'];
const RE_ABRE = new RegExp(`<(${TAGS.join('|')})(?=[\\s>])`, 'g');
const RE_ONCLICK = /\bonClick\s*=/;
const RE_TEM_TECLADO = /role=|tabIndex|onKeyDown|onKeyUp|onKeyPress|propsClicavel/;
const RE_ESCUDO = /^(stop|stopPropagation|\(?\w+\)?\s*=>\s*\w+\.stopPropagation\(\))$/;

/** Fim da tag de abertura, respeitando `{}` e strings — `=>` tem um `>`. */
function fimDaTag(src: string, inicio: number): number {
  let i = inicio;
  let prof = 0;
  let aspas: string | null = null;
  while (i < src.length) {
    const c = src[i]!;
    if (aspas) {
      if (c === aspas && src[i - 1] !== '\\') aspas = null;
    } else if (c === '"' || c === "'" || c === '`') aspas = c;
    else if (c === '{') prof++;
    else if (c === '}') prof--;
    else if (c === '>' && prof === 0) return i;
    i++;
  }
  return -1;
}

function expressaoDoOnClick(attrs: string): string {
  const m = /onClick\s*=\s*\{/.exec(attrs);
  if (!m) return '';
  let i = m.index + m[0].length - 1;
  const inicio = i;
  let prof = 0;
  let aspas: string | null = null;
  while (i < attrs.length) {
    const c = attrs[i]!;
    if (aspas) {
      if (c === aspas && attrs[i - 1] !== '\\') aspas = null;
    } else if (c === '"' || c === "'" || c === '`') aspas = c;
    else if (c === '{') prof++;
    else if (c === '}') {
      prof--;
      if (prof === 0) break;
    }
    i++;
  }
  return attrs
    .slice(inicio + 1, i)
    .split(/\s+/)
    .join(' ')
    .trim();
}

function arquivosTsx(dir: string, saida: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    if (nome.startsWith('.') || nome === 'node_modules') continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) arquivosTsx(p, saida);
    else if (p.endsWith('.tsx') && !/\.(test|spec)\.tsx$/.test(p)) saida.push(p);
  }
  return saida;
}

describe('acionável por teclado', () => {
  it('nenhum elemento clicável fora de <button> fica sem acesso por teclado', () => {
    const infratores: string[] = [];

    for (const arquivo of arquivosTsx('src')) {
      const src = readFileSync(arquivo, 'utf8');
      if (!src.includes('onClick')) continue;

      for (const m of src.matchAll(RE_ABRE)) {
        const fim = fimDaTag(src, m.index + m[0].length);
        if (fim < 0) continue;
        const attrs = src.slice(m.index + m[0].length, fim);
        if (!RE_ONCLICK.test(attrs)) continue;
        if (RE_TEM_TECLADO.test(attrs)) continue;
        if (RE_ESCUDO.test(expressaoDoOnClick(attrs))) continue;

        const antes = src.slice(Math.max(0, m.index - 400), m.index);
        if (/clicavel-safe:/i.test(antes)) continue;

        const linha = src.slice(0, m.index).split('\n').length;
        infratores.push(`${arquivo}:${linha} <${m[1]}>`);
      }
    }

    expect(infratores).toEqual([]);
  });
});
