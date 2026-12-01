// Guard-rail estático: toda leitura de lista numa tabela que JÁ passa do teto de
// 1000 linhas do PostgREST precisa paginar com `fetchAllRows`.
//
// Sem paginação a resposta é truncada em ~1000 linhas SEM erro: a tela soma
// menos do que existe e parece certa. Medido em produção (projeto
// usyxfpqlsspldubptrdl) em 01/12/2026:
//
//   activities ............. 2.229 linhas vivas
//   tasks .................. 1.554 linhas vivas
//   deal_stage_history ..... 1.429 linhas
//
// Consulta com janela de data continua abaixo do teto hoje, e por isso não é
// cobrada aqui — o gatilho é ler a tabela inteira.
//
// Caso legítimo escapa com `// paginacao-safe: <razão>` na linha imediatamente
// acima do `.from(...)`. Mesmo mecanismo do guard-rail irmão em
// `all-in-calls.test.ts`, que cobre `.in()` de alta cardinalidade.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Tabelas medidas acima de 1000 linhas em produção. */
const TABELAS_ACIMA_DO_TETO = ['activities', 'tasks', 'deal_stage_history'];

const RE_FROM = new RegExp(
  `\\.from\\(\\s*['"](${TABELAS_ACIMA_DO_TETO.join('|')})['"]\\s*\\)`
);

/** Coluna que restringe a UM registro — aí o volume não é a tabela inteira. */
const RE_EQ_REGISTRO = /\.eq\(\s*['"](id|sale_id|client_id|deal_id|quote_id)['"]/;

/** Janela de data: o recorte já mantém o resultado abaixo do teto. */
const RE_JANELA_DATA =
  /\.(gte|gt|lte|lt)\(\s*['"](created_at|entered_at|exited_at|due_date|completed_at|occurred_at|updated_at|date)['"]/;

/** Encerra a cadeia sem risco de truncar. */
const RE_SEGURO =
  /\.range\(|\.limit\(|\.single\(|\.maybeSingle\(|head:\s*true|count:\s*'exact'/;

/** Escrita, não leitura de lista. */
const RE_ESCRITA = /\.(update|insert|upsert|delete)\(/;

function arquivosFonte(dir: string, out: string[] = []) {
  for (const nome of readdirSync(dir)) {
    if (nome === 'node_modules' || nome === '__generated' || nome.startsWith('.'))
      continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) arquivosFonte(p, out);
    else if (/\.tsx?$/.test(p) && !/\.(test|spec)\.tsx?$/.test(p)) out.push(p);
  }
  return out;
}

describe('guard-rail de paginação (fetchAllRows)', () => {
  it('nenhuma leitura de tabela inteira acima de 1000 linhas fica sem fetchAllRows', () => {
    const infratores: string[] = [];

    for (const arquivo of arquivosFonte('src')) {
      const src = readFileSync(arquivo, 'utf8');
      if (!RE_FROM.test(src)) continue;
      if (arquivo.endsWith('fetchAllRows.ts')) continue;

      const linhas = src.split('\n');
      for (let i = 0; i < linhas.length; i++) {
        if (!RE_FROM.test(linhas[i] ?? '')) continue;

        // escape explícito no bloco de comentário imediatamente acima
        // (o motivo medido costuma ocupar mais de uma linha)
        let anterior = i - 1;
        let escapou = false;
        while (anterior >= 0) {
          const t = (linhas[anterior] ?? '').trim();
          if (t === '') {
            anterior--;
            continue;
          }
          if (!t.startsWith('//')) break;
          if (/paginacao-safe:/i.test(t)) {
            escapou = true;
            break;
          }
          anterior--;
        }
        if (escapou) continue;

        // a cadeia vai do .from(...) até o primeiro ';'
        const cadeia: string[] = [];
        for (let j = i; j < Math.min(i + 20, linhas.length); j++) {
          cadeia.push(linhas[j] ?? '');
          if ((linhas[j] ?? '').includes(';')) break;
        }
        const txt = cadeia.join('\n');

        if (!txt.includes('.select(')) continue;
        if (RE_ESCRITA.test(txt)) continue;
        if (RE_SEGURO.test(txt)) continue;
        if (RE_JANELA_DATA.test(txt)) continue;
        if (RE_EQ_REGISTRO.test(txt)) continue;

        infratores.push(
          `${arquivo}:${i + 1}  →  ${(linhas[i] ?? '').trim().slice(0, 120)}`
        );
      }
    }

    expect(infratores).toEqual([]);
  });

  it('a lista de tabelas vigiadas não ficou vazia por acidente', () => {
    expect(TABELAS_ACIMA_DO_TETO.length).toBeGreaterThan(0);
  });
});
