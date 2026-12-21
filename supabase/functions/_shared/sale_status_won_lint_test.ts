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

/**
 * Vocabulário que só existe em `sales.status` — nunca em status de tarefa,
 * de automação ou de carteira. É o que torna as duas regras abaixo seguras
 * sem precisar saber de qual tabela é a consulta ('completed' e 'pending'
 * ficam de fora de propósito: `cadence_tasks.status` também os usa).
 */
const SO_DE_VENDA = ["won", "closed", "lost", "cancelled"];
const DECIDIDOS = ["completed", "won", "closed", "lost", "cancelled"];

/** `.eq("status", "won")` — em uma linha ou quebrado pelo formatador. */
const RE_EQ_STATUS =
  /\.eq\(\s*['"]status['"]\s*,\s*['"]([a-z_]+)['"]/g;

/** A string de lista do PostgREST: `.not("status","in","(a,b,c)")`. */
const RE_NOT_IN_STATUS =
  /\.not\(\s*['"]status['"]\s*,\s*['"]in['"]\s*,\s*[`'"]\(([^)]*)\)[`'"]/g;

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

  // O formatador do Deno quebra `.eq("status", "won")` em três linhas, então
  // as duas regras abaixo olham o arquivo inteiro, não linha a linha.
  const linhaDe = (indice: number) =>
    texto.slice(0, indice).split("\n").length;

  for (const m of texto.matchAll(RE_EQ_STATUS)) {
    if (!SO_DE_VENDA.includes(m[1])) continue;
    achados.push({
      arquivo: rel,
      linha: linhaDe(m.index ?? 0),
      literal: m[0],
      falta: ["as outras grafias — troque por .in() com a lista canônica"],
    });
  }

  for (const m of texto.matchAll(RE_NOT_IN_STATUS)) {
    const itens = m[1].split(",").map((t) => t.trim().replace(/['"]/g, ""));
    if (!itens.some((t) => SO_DE_VENDA.includes(t))) continue;
    const falta = DECIDIDOS.filter((t) => !itens.includes(t));
    if (falta.length === 0) continue;
    achados.push({
      arquivo: rel,
      linha: linhaDe(m.index ?? 0),
      literal: m[0],
      falta,
    });
  }

  return achados;
}

// Guarda que não pega nada não prova nada: as três regras são exercitadas
// contra os padrões reais que existiam na main antes deste conserto.
Deno.test("as regras pegam os padroes que estavam na main", () => {
  const casos: Array<[string, number]> = [
    // Regra 1 — array literal com 'won' sem 'closed'.
    [`.in("status", ["won", "completed"])`, 1],
    // Regra 2 — igualdade simples, em uma linha e quebrada pelo formatador.
    [`.eq("status", "won")`, 1],
    ['.eq(\n  "status",\n  "lost",\n)', 1],
    // Regra 3 — exclusão de decididas esquecendo 'won' e 'closed'.
    [`.not("status", "in", "(completed,lost,cancelled)")`, 1],
    // Sem falso positivo: lista canônica completa e status de outra tabela.
    [`.in("status", ["completed", "won", "closed"])`, 0],
    [`.not('status', 'in', '(completed,won,closed,lost,cancelled)')`, 0],
    [`.from("cadence_tasks").eq("status", "completed")`, 0],
    [`.from("client_portfolio").eq("status", "active")`, 0],
  ];
  for (const [trecho, esperado] of casos) {
    assertEquals(
      infracoesNoTexto("sintetico.ts", trecho).length,
      esperado,
      `trecho: ${trecho}`,
    );
  }
});

/**
 * Segunda e terceira regras (dez/2026): a primeira só olhava array literal
 * com o token 'won', então passavam em branco `.eq("status","won")` —
 * TerritoryWars, EnhancedTVMode e pipeline-pulse-aggregator viviam assim — e
 * `.not("status","in","(completed,lost,cancelled)")`, que esquece 'won' e
 * 'closed' e deixa negócio ganho pelo Bitrix24 passar como pipeline aberto.
 */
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
