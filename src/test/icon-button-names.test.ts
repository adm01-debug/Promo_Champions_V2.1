import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Guard-rail: botão que só tem ícone e TEM ação precisa de nome acessível.
 *
 * Sem `aria-label`, o leitor de tela anuncia apenas "botão" — quem usa leitor
 * não consegue distinguir "excluir cliente" de "editar cliente". Medido em
 * 01/12/2026: 20 botões nessa situação, incluindo dois de exclusão
 * (QuoteCard e SequenceStepCard).
 *
 * `Tooltip` NÃO resolve: o Radix o expõe como `aria-describedby`, que é
 * descrição, não nome. E também não conta como ação — tooltip só mostra texto.
 *
 * Botão sem ação nenhuma não entra aqui de propósito: rotular um botão morto é
 * pior do que deixá-lo sem nome, porque passa a anunciar uma ação que não
 * existe. Esses estão listados na PR como achado separado.
 */
const RE_BOTAO = /<Button\b([^>]*?)>([\s\S]*?)<\/Button>/g;
const RE_SO_ICONE = /^\s*<[A-Z]\w*(?:\s[^>]*)?\/>\s*$/;
/** Estes gatilhos dão comportamento ao botão; Tooltip não. */
const RE_DELEGA =
  /<(Popover|DropdownMenu|AlertDialog|Dialog|Sheet|Collapsible)Trigger asChild>/;

function arquivosTsx(dir: string, saida: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    if (nome.startsWith('.') || nome === 'node_modules') continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) {
      arquivosTsx(p, saida);
      continue;
    }
    if (p.endsWith('.tsx') && !/\.(test|spec)\.tsx$/.test(p)) saida.push(p);
  }
  return saida;
}

function temNome(attrs: string, conteudo: string): boolean {
  return (
    attrs.includes('aria-label') ||
    attrs.includes('aria-labelledby') ||
    attrs.includes('title=') ||
    conteudo.includes('sr-only')
  );
}

function temAcao(attrs: string, antes: string): boolean {
  return (
    attrs.includes('onClick') ||
    attrs.includes('type="submit"') ||
    attrs.includes('asChild') ||
    RE_DELEGA.test(antes)
  );
}

describe('nome acessível em botão só de ícone', () => {
  it('nenhum botão só-ícone com ação fica sem nome acessível', () => {
    const infratores: string[] = [];

    for (const arquivo of arquivosTsx('src')) {
      const src = readFileSync(arquivo, 'utf8');
      if (!src.includes('<Button')) continue;

      for (const m of src.matchAll(RE_BOTAO)) {
        const attrs = m[1] ?? '';
        const conteudo = m[2] ?? '';
        if (!RE_SO_ICONE.test(conteudo)) continue;
        if (temNome(attrs, conteudo)) continue;
        if (!temAcao(attrs, src.slice(Math.max(0, m.index - 400), m.index))) continue;

        const linha = src.slice(0, m.index).split('\n').length;
        const icone = /<([A-Z]\w*)/.exec(conteudo)?.[1] ?? '?';
        infratores.push(`${arquivo}:${linha}  <${icone}>`);
      }
    }

    expect(infratores).toEqual([]);
  });
});
