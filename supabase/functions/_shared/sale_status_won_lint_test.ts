import { walk } from "https://deno.land/std@0.224.0/fs/walk.ts";
import {
  fromFileUrl,
  relative,
  resolve,
} from "https://deno.land/std@0.224.0/path/mod.ts";
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

/**
 * Lint test: lista de status "venda ganha" escrita à mão não pode omitir
 * 'closed'.
 *
 * O CHECK de `sales.status` aceita 'completed' (lançamento manual) e os aliases
 * do sync Bitrix24, 'won' e 'closed'. Em 01/12/2026 o banco oficial tinha 464
 * vendas 'won' e **86 'closed'** — 15,6% das 550 ganhas. Qualquer filtro que
 * liste 'won' e esqueça 'closed' subconta receita, vitória e taxa de conversão;
 * foi exatamente essa falha que deixou o card de receita do dashboard em
 * R$ 0,00 (ver 20261201021500_fix_metricas_usam_deal_status.sql).
 *
 * Regra: **todo array literal que contiver 'won' deve conter também
 * 'completed' e 'closed'.** O token 'won' é o que torna a heurística segura —
 * só venda usa esse status, então lista de status de tarefa ('completed',
 * 'pending') não entra aqui e não gera falso positivo.
 *
 * O conserto certo é importar `_shared/sale-statuses.ts`
 * (WON_SALE_STATUSES / isWonSaleStatus), que é a fonte única.
 */
const RAIZ_FUNCOES = resolve(fromFileUrl(import.meta.url), "../..");

/** Array literal em uma linha, com strings simples ou duplas. */
const RE_LITERAL = /\[[^\]\n]*\]/g;

interface Infracao {
  arquivo: string;
  linha: number;
  literal: string;
  falta: string[];
}

function tokens(literal: string): string[] {
  return [...literal.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
}

function infracoesNoTexto(rel: string, texto: string): Infracao[] {
  const achados: Infracao[] = [];
  const linhas = texto.split("\n");
  for (let i = 0; i < linhas.length; i++) {
    for (const m of linhas[i].matchAll(RE_LITERAL)) {
      const itens = tokens(m[0]);
      if (!itens.includes("won")) continue;
      const falta = ["completed", "closed"].filter((t) => !itens.includes(t));
      if (falta.length === 0) continue;
      achados.push({ arquivo: rel, linha: i + 1, literal: m[0], falta });
    }
  }
  return achados;
}

Deno.test("lista de venda ganha escrita a mao nao pode omitir 'closed'", async () => {
  const infracoes: Infracao[] = [];
  for await (
    const entrada of walk(RAIZ_FUNCOES, {
      exts: [".ts"],
      includeDirs: false,
      skip: [/node_modules/, /\.git/, /_shared\/sale-statuses\.ts$/, /_test\.ts$/, /\.test\.ts$/],
    })
  ) {
    const rel = relative(RAIZ_FUNCOES, entrada.path);
    const texto = await Deno.readTextFile(entrada.path);
    if (!texto.includes("won")) continue;
    infracoes.push(...infracoesNoTexto(rel, texto));
  }

  const descricao = infracoes.map((o) =>
    `${o.arquivo}:${o.linha} ${o.literal} — falta ${o.falta.join(" e ")}`
  );
  assertEquals(
    descricao,
    [],
    `Lista de status "ganha" incompleta. Importe WON_SALE_STATUSES/isWonSaleStatus de _shared/sale-statuses.ts:\n${
      descricao.join("\n")
    }`,
  );
});
