/**
 * Totalização das comissões na tela do vendedor (etapa 146 / achado A-147).
 *
 * O valor que vale é `commission_amount` — o que o trigger
 * `private.handle_sale_commissions()` gravou com a regra que casou ou com o
 * fallback de 5%. Recalcular `percentage * base_amount` aqui abriria espaço
 * para a tela mostrar número diferente do banco (achado A-128). Cancelada fica
 * fora de todos os totais.
 */

export interface TotaisComissao {
  pending: number;
  approved: number;
  paid: number;
  all: number;
}

export interface ComissaoParaTotal {
  status: string;
  commission_amount: number | null | undefined;
}

export function totalizarComissoes(lista: readonly ComissaoParaTotal[]): TotaisComissao {
  const t: TotaisComissao = { pending: 0, approved: 0, paid: 0, all: 0 };
  for (const c of lista) {
    const valor = Number(c.commission_amount);
    if (!Number.isFinite(valor)) continue;
    if (c.status === 'cancelled') continue;
    t.all += valor;
    if (c.status === 'pending') t.pending += valor;
    else if (c.status === 'approved') t.approved += valor;
    else if (c.status === 'paid') t.paid += valor;
  }
  return t;
}
