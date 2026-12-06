// Dimensoes reais da venda (categoria/canal) usadas no calculo dos padroes.
import type { Analysis } from "./analise.ts";

/** Dimensão real da venda, carregada junto da análise (join com `sales`). */
export interface AnaliseComOrigem extends Analysis {
  category: string | null;
  source: string | null;
}

/**
 * Rótulos que o classificador grava quando não conseguiu classificar (ou que
 * chegaram corrompidos por encoding). Não são motivo de perda: virar padrão
 * com eles é o mesmo que não ter padrão nenhum.
 */
const ROTULOS_VAZIOS = new Set([
  "não informado",
  "não classificado",
  "nao informado",
  "nao classificado",
  "sem informação",
  "sem informacao",
  "outro",
  "outros",
  "desconhecido",
]);

export function rotuloUtil(valor: string | null | undefined): string | null {
  const t = (valor ?? "").trim();
  if (!t) return null;
  if ([...t].some((c) => c.charCodeAt(0) === 0xfffd)) return null;
  if (/[\u00c3\u00c2][\u0080-\u00bf]/.test(t)) return null;
  if (ROTULOS_VAZIOS.has(t.toLowerCase())) return null;
  return t;
}

/** Categoria/fonte: dominios fixos; vazio e "other" nao formam padrao. */
export function dimensaoUtil(valor: string | null | undefined): string | null {
  const t = (valor ?? "").trim().toLowerCase();
  if (!t || t === "other" || t === "outros" || t === "unknown") return null;
  return t;
}

/**
 * Padrões calculados só a partir do que a venda realmente registrou.
 * `win_loss_analyses.primary_reason` é descartado quando vem vazio/rotulado:
 * na prática 100% das linhas de produção estavam assim.
 */
export function aggregateDeDimensoes(rows: AnaliseComOrigem[]) {
  const total = rows.length || 1;
  const grupos = new Map<
    string,
    { wins: number; losses: number; cycle: number[]; amt: number[] }
  >();
  const acumular = (tipo: string, valor: string, r: AnaliseComOrigem) => {
    const chave = `${tipo}::${valor}`;
    const g = grupos.get(chave) ?? { wins: 0, losses: 0, cycle: [], amt: [] };
    if (r.outcome === "won") g.wins++;
    else g.losses++;
    g.cycle.push(r.cycle_days ?? 0);
    g.amt.push(r.amount ?? 0);
    grupos.set(chave, g);
  };

  for (const r of rows) {
    const categoria = dimensaoUtil(r.category) ?? dimensaoUtil(r.segment);
    const fonte = dimensaoUtil(r.source);
    if (categoria) acumular("icp_match", categoria, r);
    if (fonte) acumular("canal_aquisicao", fonte, r);
    if (categoria && fonte) {
      acumular("canal_x_segmento", `${categoria} × ${fonte}`, r);
    }
  }

  const media = (arr: number[]) =>
    arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  const patterns: Array<Record<string, unknown>> = [];
  for (const [chave, g] of grupos) {
    const tipo = chave.split("::")[0];
    const valor = chave.slice(tipo.length + 2);
    const n = g.wins + g.losses;
    patterns.push({
      pattern_type: tipo,
      label: valor,
      outcome: g.wins >= g.losses ? "won" : "lost",
      frequency: n,
      win_rate: (g.wins / n) * 100,
      avg_cycle_days: media(g.cycle),
      avg_amount: media(g.amt),
      confidence: Math.min(100, (n / total) * 100 * 2),
    });
  }
  return patterns;
}
