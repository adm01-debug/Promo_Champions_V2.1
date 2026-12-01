import { isWonSaleStatus } from '@/constants';

/**
 * Separa, da lista de registros de um cliente, só o que foi VENDIDO.
 *
 * `useClient360` consultava `sales` sem filtro de status e usava a lista
 * inteira para LTV, ticket médio, número de pedidos, frequência de compra,
 * última compra, risco de churn, produtos mais comprados, histórico de gastos,
 * sensibilidade a preço e dia/hora preferidos. Ou seja: lead, proposta,
 * proposta PERDIDA e pedido CANCELADO contavam como compra.
 *
 * Medido no banco oficial em 01/12/2026: das 957 linhas de `sales`, 407
 * (42,5%) não são venda ganha — R$ 2.269.274,56 de R$ 6.007.118,40 (37,8%) era
 * valor que nunca foi vendido. Um cliente aparecia com 900 pedidos e LTV de
 * R$ 4.793.044,40 quando o correto era 505 pedidos e R$ 2.666.269,84 (80% de
 * inflação).
 *
 * "Ganha" é o conjunto canônico de `src/constants/index.ts`
 * (`WON_SALE_STATUSES` = completed | won | closed): entrada manual grava
 * 'completed' e o sync Bitrix24 grava 'won' ou 'closed'. Esquecer 'closed'
 * reintroduz o mesmo buraco por outro caminho.
 *
 * A lista completa continua indo para a tela em `orders`, porque
 * `Client360View` tem filtro de status e o histórico de propostas perdidas é
 * útil ali — o que não pode é entrar na conta do dinheiro.
 */
export function apenasVendasGanhas<T extends { status?: string | null }>(
  registros: readonly T[]
): T[] {
  return registros.filter(r => isWonSaleStatus(r.status));
}

/** Soma de `amount`, tolerante a null/string (a coluna é numeric). */
export function somaValor(
  registros: readonly { amount?: number | string | null }[]
): number {
  return registros.reduce((acc, r) => acc + Number(r.amount || 0), 0);
}
