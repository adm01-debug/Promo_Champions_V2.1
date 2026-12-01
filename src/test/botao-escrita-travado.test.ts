import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Guard-rail: botão que dispara ESCRITA no banco precisa travar no clique.
 *
 * `<Button onClick={() => criar.mutate(...)}>` sem `disabled` aceita duplo
 * clique e dispara a mutation duas vezes — registro duplicado em criação,
 * delete repetido em exclusão. Medido em 01/12/2026: 46 botões assim, entre
 * eles "Call Rápida"/"Email Rápido" (gravam atividade), "Criar Temporada",
 * adicionar membro em squad e duplicar playbook.
 *
 * A trava é `disabled={<mutation>.isPending}` (TanStack Query v5; `isLoading`
 * não existe mais para mutation). Quando o botão está dentro de um `.map()`, o
 * `isPending` simples trava a lista inteira durante o envio — é o padrão do
 * resto do repo e é melhor que duplicar registro.
 *
 * FORA DO ESCOPO desta varredura: `<Button type="submit">`. O gatilho dele é o
 * `onSubmit` do form, e saber se aquele handler escreve no banco exige seguir a
 * função — não dá para decidir pela tag. Em `WebhookTimelinePage.tsx:129`, por
 * exemplo, o submit só chama `setSearchParams`: duplo clique ali reescreve a
 * URL de filtro e nada mais. Form que escreve e não trava é dívida separada.
 *
 * Também não é detectável aqui o botão que recebe a ação por prop
 * (`onDelete(n.id)`): a mutation vive no componente pai. `NotificationCenter`
 * resolveu isso passando `acaoEmVoo` junto com as callbacks.
 */
const RE_ABRE = /<(Button|button)(?=[\s>])/g;
const RE_ONCLICK = /\bonClick\s*=/;
const RE_ESCRITA = /\.(mutate|mutateAsync)\s*\(/;
const RE_TRAVA = /\bdisabled\s*=|isPending|isSubmitting|aria-busy/;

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

function arquivosTsx(dir: string, saida: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    if (nome.startsWith('.') || nome === 'node_modules') continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) arquivosTsx(p, saida);
    else if (p.endsWith('.tsx') && !/\.(test|spec)\.tsx$/.test(p)) saida.push(p);
  }
  return saida;
}

function destravadosEm(arquivo: string): string[] {
  const src = readFileSync(arquivo, 'utf8');
  if (!RE_ESCRITA.test(src)) return [];
  const achados: string[] = [];
  for (const m of src.matchAll(RE_ABRE)) {
    const inicio = m.index + m[0].length;
    const fim = fimDaTag(src, inicio);
    if (fim < 0) continue;
    const attrs = src.slice(inicio, fim);
    if (!RE_ONCLICK.test(attrs) || !RE_ESCRITA.test(attrs)) continue;
    if (RE_TRAVA.test(attrs)) continue;
    achados.push(`${arquivo}:${src.slice(0, m.index).split('\n').length}`);
  }
  return achados;
}

describe('botão de escrita travado', () => {
  it('nenhum botão chama .mutate() sem disabled no clique', () => {
    const infratores = arquivosTsx('src').flatMap(destravadosEm);
    expect(infratores).toEqual([]);
  });
});
