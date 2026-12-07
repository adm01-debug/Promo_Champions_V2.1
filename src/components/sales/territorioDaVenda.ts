import type { TerritoryOption } from '@/hooks/sales/useTerritoryOptions';

/** Valor do Select quando o usuario escolhe nao vincular territorio. */
export const SEM_TERRITORIO = '__sem_territorio__';

function normalizar(valor: string): string {
  return valor.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// territories.name nasce de COALESCE(product_name, category, 'Outros'), logo o
// territorio da venda e o que casa com o produto e, na falta dele, a categoria.
export function sugerirTerritorio(
  territorios: TerritoryOption[],
  productName?: string | null,
  category?: string | null
): string | undefined {
  for (const alvo of [productName, category]) {
    if (!alvo || !alvo.trim()) continue;
    const achado = territorios.find(t => normalizar(t.name) === normalizar(alvo));
    if (achado) return achado.id;
  }
  return undefined;
}

/** Converte o valor do Select no que vai para sales.territory_id. */
export function territorioParaGravar(valor?: string): string | undefined {
  if (!valor || valor === SEM_TERRITORIO) return undefined;
  return valor;
}

/**
 * Valor do Select depois de trocar o produto. A sugestao so substitui o que o
 * proprio sistema colocou (vazio ou a sugestao anterior); se o vendedor escolheu
 * outro territorio na mao, a escolha dele fica. Sem sugestao nova, o territorio
 * sugerido para o produto anterior sai (nao fica gravado no produto errado).
 */
export function territorioAposTrocarProduto(
  atual: string | undefined,
  sugestaoAnterior: string | undefined,
  sugestaoNova: string | undefined
): string {
  const naoEscolhidoNaMao =
    !atual || atual === SEM_TERRITORIO || atual === sugestaoAnterior;
  if (!naoEscolhidoNaMao) return atual;
  return sugestaoNova ?? SEM_TERRITORIO;
}
