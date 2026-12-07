import type { TerritoryOption } from '@/hooks/sales/useTerritoryOptions';

/** Valor do Select quando o usuario escolhe nao vincular territorio. */
export const SEM_TERRITORIO = '__sem_territorio__';

function normalizar(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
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
