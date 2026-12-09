/**
 * Regras de preço do orçamento (CPQ) — módulo puro, sem I/O.
 *
 * Duas fontes de regra (tabelas administradas em /admin/regras-de-preco):
 *  - pricing_rules (rule_type = 'quantity_tier'): escalonamento por quantidade.
 *    "A partir de N unidades, X% de desconto". product_id nulo = vale para qualquer produto.
 *  - price_protection_rules: margem mínima por produto. Com `auto_apply`, o desconto
 *    que romperia a margem é cortado sozinho; sem ele, só gera alerta.
 *
 * Nada aqui fala com o banco: o orçamento (src/pages/Orcamentos.tsx) lê as regras
 * via hook e entrega para `avaliarDescontoDoOrcamento`.
 */

/** Único tipo de regra de pricing_rules que o cálculo entende. */
export const TIPO_REGRA_ESCALONAMENTO = 'quantity_tier';

export interface RegraEscalonamento {
  id: string;
  nome: string;
  /** null = regra global (qualquer produto). */
  produtoId: string | null;
  quantidadeMinima: number;
  descontoPct: number;
}

export interface RegraProtecaoMargem {
  id: string;
  /** null = regra global (qualquer produto). */
  produtoId: string | null;
  margemMinimaPct: number;
  autoAplicar: boolean;
}

export interface LinhaOrcamento {
  /** null/undefined = produto não identificado no catálogo (só regra global se aplica). */
  produtoId?: string | null;
  quantidade: number;
  precoUnitario: number;
  /** Custo unitário (products.default_cost). Sem custo, a margem não é avaliável. */
  custoUnitario?: number | null;
}

export type SeveridadeAlerta = 'abaixo_da_margem' | 'sem_custo';

export interface AlertaMargem {
  indiceLinha: number;
  tipo: SeveridadeAlerta;
  margemPct: number | null;
  margemMinimaPct: number;
  /** true quando a regra tinha auto_apply e o desconto foi cortado. */
  corrigidoAutomaticamente: boolean;
}

export interface AvaliacaoLinha {
  subtotal: number;
  regraEscalonamento: RegraEscalonamento | null;
  descontoEscalonadoPct: number;
  descontoEscalonado: number;
  descontoManual: number;
  descontoTotal: number;
  total: number;
  margemPct: number | null;
  regraProtecao: RegraProtecaoMargem | null;
}

export interface AvaliacaoOrcamento {
  subtotal: number;
  /** Soma dos descontos de escalonamento (sugestão das regras). */
  descontoEscalonadoTotal: number;
  /** Desconto manual efetivamente aplicado (depois do corte por margem). */
  descontoManualAplicado: number;
  /** Desconto manual pedido, antes do corte. */
  descontoManualSolicitado: number;
  descontoTotal: number;
  total: number;
  linhas: AvaliacaoLinha[];
  alertas: AlertaMargem[];
  /** true se o desconto pedido foi reduzido por regra auto_apply. */
  descontoCortado: boolean;
}

const arredondar = (v: number): number => Math.round((v + Number.EPSILON) * 100) / 100;

const finito = (v: unknown, padrao = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : padrao;
};

/** Margem % de um preço sobre o custo: (preço − custo) / preço. Null se o preço não é positivo. */
export function calcularMargemPct(preco: number, custo: number): number | null {
  if (!(preco > 0)) return null;
  return arredondar(((preco - custo) / preco) * 100);
}

/** Menor preço de venda que ainda respeita a margem mínima: custo / (1 − margem). */
export function precoPisoPorMargem(
  custo: number,
  margemMinimaPct: number
): number | null {
  if (margemMinimaPct >= 100) return null;
  return arredondar(custo / (1 - margemMinimaPct / 100));
}

/**
 * Escolhe o degrau de escalonamento da linha.
 * Elegíveis: quantidade >= mínima e (global ou do mesmo produto). Regra específica do
 * produto ganha da global; dentro do grupo, vence o maior degrau (e, empatando, o maior desconto).
 */
export function escolherEscalonamento(
  regras: readonly RegraEscalonamento[],
  produtoId: string | null | undefined,
  quantidade: number
): RegraEscalonamento | null {
  const elegiveis = regras.filter(
    r =>
      r.quantidadeMinima > 0 &&
      r.descontoPct > 0 &&
      quantidade >= r.quantidadeMinima &&
      (r.produtoId === null || (produtoId != null && r.produtoId === produtoId))
  );
  if (elegiveis.length === 0) return null;
  const melhor = (grupo: RegraEscalonamento[]) =>
    grupo.reduce<RegraEscalonamento | null>((acc, r) => {
      if (!acc) return r;
      if (r.quantidadeMinima !== acc.quantidadeMinima) {
        return r.quantidadeMinima > acc.quantidadeMinima ? r : acc;
      }
      return r.descontoPct > acc.descontoPct ? r : acc;
    }, null);
  const especificas = elegiveis.filter(r => r.produtoId !== null);
  return melhor(especificas.length > 0 ? especificas : elegiveis);
}

/** Regra de margem da linha: a específica do produto (a mais exigente) ou, na falta, a global. */
export function escolherProtecao(
  regras: readonly RegraProtecaoMargem[],
  produtoId: string | null | undefined
): RegraProtecaoMargem | null {
  const maisExigente = (grupo: RegraProtecaoMargem[]) =>
    grupo.reduce<RegraProtecaoMargem | null>(
      (acc, r) => (!acc || r.margemMinimaPct > acc.margemMinimaPct ? r : acc),
      null
    );
  const especificas =
    produtoId != null ? regras.filter(r => r.produtoId === produtoId) : [];
  if (especificas.length > 0) return maisExigente(especificas);
  return maisExigente(regras.filter(r => r.produtoId === null));
}

/** Desconto máximo (em R$) que a linha suporta sem romper a margem mínima. */
function descontoMaximoDaLinha(
  linha: LinhaOrcamento,
  subtotal: number,
  protecao: RegraProtecaoMargem
): number | null {
  const custo = linha.custoUnitario;
  if (custo == null || !Number.isFinite(custo)) return null;
  const piso = precoPisoPorMargem(custo, protecao.margemMinimaPct);
  if (piso === null) return 0;
  return Math.max(0, arredondar(subtotal - piso * linha.quantidade));
}

/**
 * Calcula o desconto do orçamento aplicando as duas regras.
 *
 * `descontoManual` é o desconto total pedido pelo vendedor (campo "Desconto Estratégico").
 * Ele é rateado entre as linhas proporcionalmente ao valor depois do escalonamento. Linhas
 * com regra de margem `auto_apply` e custo conhecido têm o desconto (escalonado + manual)
 * limitado ao teto da margem; as demais só geram alerta quando ficam abaixo dela.
 */
export function avaliarDescontoDoOrcamento(entrada: {
  linhas: readonly LinhaOrcamento[];
  regrasEscalonamento: readonly RegraEscalonamento[];
  regrasProtecao: readonly RegraProtecaoMargem[];
  descontoManual: number;
}): AvaliacaoOrcamento {
  const { linhas, regrasEscalonamento, regrasProtecao } = entrada;
  const solicitado = Math.max(0, finito(entrada.descontoManual));

  const base = linhas.map(l => {
    const quantidade = Math.max(0, finito(l.quantidade));
    const preco = Math.max(0, finito(l.precoUnitario));
    const subtotal = arredondar(quantidade * preco);
    const regra = escolherEscalonamento(regrasEscalonamento, l.produtoId, quantidade);
    const descontoEscalonadoPct = regra?.descontoPct ?? 0;
    const protecao = escolherProtecao(regrasProtecao, l.produtoId);
    const tetoLinha = protecao?.autoAplicar
      ? descontoMaximoDaLinha(
          { ...l, quantidade, precoUnitario: preco },
          subtotal,
          protecao
        )
      : null;
    let descontoEscalonado = arredondar((subtotal * descontoEscalonadoPct) / 100);
    // O próprio escalonamento também respeita o teto da margem quando auto_apply.
    let escalonamentoCortado = false;
    if (tetoLinha !== null && descontoEscalonado > tetoLinha) {
      descontoEscalonado = tetoLinha;
      escalonamentoCortado = true;
    }
    return {
      quantidade,
      preco,
      subtotal,
      regra,
      descontoEscalonadoPct,
      descontoEscalonado,
      protecao,
      tetoLinha,
      escalonamentoCortado,
    };
  });

  const subtotalGeral = arredondar(base.reduce((s, b) => s + b.subtotal, 0));
  const liquidoAposEscalonamento = base.map(b =>
    Math.max(0, arredondar(b.subtotal - b.descontoEscalonado))
  );
  const totalLiquido = liquidoAposEscalonamento.reduce((s, v) => s + v, 0);
  // O desconto manual nunca passa do que sobra depois do escalonamento.
  const manualLimitado = Math.min(solicitado, totalLiquido);

  const parteBruta = base.map((_, i) =>
    totalLiquido > 0
      ? arredondar((manualLimitado * (liquidoAposEscalonamento[i] ?? 0)) / totalLiquido)
      : 0
  );
  const manualPorLinha = base.map((b, i) =>
    b.tetoLinha === null
      ? (parteBruta[i] ?? 0)
      : Math.min(
          parteBruta[i] ?? 0,
          Math.max(0, arredondar(b.tetoLinha - b.descontoEscalonado))
        )
  );

  const alertas: AlertaMargem[] = [];
  const resultadoLinhas: AvaliacaoLinha[] = base.map((b, i) => {
    const descontoManual = manualPorLinha[i] ?? 0;
    const descontoTotal = arredondar(b.descontoEscalonado + descontoManual);
    const total = arredondar(b.subtotal - descontoTotal);
    const custo = linhas[i]?.custoUnitario;
    const temCusto = custo != null && Number.isFinite(custo);
    const margemPct =
      temCusto && total > 0 ? calcularMargemPct(total, custo * b.quantidade) : null;

    if (b.protecao) {
      const cortou =
        b.protecao.autoAplicar &&
        (b.escalonamentoCortado || descontoManual < (parteBruta[i] ?? 0) - 0.005);
      if (!temCusto) {
        alertas.push({
          indiceLinha: i,
          tipo: 'sem_custo',
          margemPct: null,
          margemMinimaPct: b.protecao.margemMinimaPct,
          corrigidoAutomaticamente: false,
        });
      } else if (margemPct !== null && margemPct < b.protecao.margemMinimaPct - 0.005) {
        alertas.push({
          indiceLinha: i,
          tipo: 'abaixo_da_margem',
          margemPct,
          margemMinimaPct: b.protecao.margemMinimaPct,
          corrigidoAutomaticamente: false,
        });
      } else if (cortou) {
        alertas.push({
          indiceLinha: i,
          tipo: 'abaixo_da_margem',
          margemPct,
          margemMinimaPct: b.protecao.margemMinimaPct,
          corrigidoAutomaticamente: true,
        });
      }
    }

    return {
      subtotal: b.subtotal,
      regraEscalonamento: b.regra,
      descontoEscalonadoPct: b.descontoEscalonadoPct,
      descontoEscalonado: b.descontoEscalonado,
      descontoManual,
      descontoTotal,
      total,
      margemPct,
      regraProtecao: b.protecao,
    };
  });

  const descontoManualAplicado = arredondar(manualPorLinha.reduce((s, v) => s + v, 0));
  const descontoEscalonadoTotal = arredondar(
    base.reduce((s, b) => s + b.descontoEscalonado, 0)
  );
  const descontoTotal = arredondar(descontoEscalonadoTotal + descontoManualAplicado);

  return {
    subtotal: subtotalGeral,
    descontoEscalonadoTotal,
    descontoManualAplicado,
    descontoManualSolicitado: solicitado,
    descontoTotal,
    total: arredondar(subtotalGeral - descontoTotal),
    linhas: resultadoLinhas,
    alertas,
    descontoCortado:
      descontoManualAplicado < arredondar(manualLimitado) - 0.005 ||
      base.some(b => b.escalonamentoCortado),
  };
}
