import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type {
  RegraEscalonamento,
  RegraProtecaoMargem,
} from '@/lib/pricing/regrasDePreco';
import {
  paraRegraEscalonamento,
  paraRegraProtecao,
  REGRAS_PRECO_KEYS,
} from './useRegrasDePreco';

export interface RegrasDoOrcamento {
  escalonamento: RegraEscalonamento[];
  protecao: RegraProtecaoMargem[];
}

/** Regras ATIVAS que o cálculo do orçamento (CPQ) aplica. Qualquer papel autenticado lê (RLS). */
export function useRegrasDoOrcamento() {
  return useQuery({
    queryKey: REGRAS_PRECO_KEYS.orcamento,
    queryFn: async (): Promise<RegrasDoOrcamento> => {
      const [esc, prot] = await Promise.all([
        supabase.from('pricing_rules').select('*').eq('active', true),
        supabase.from('price_protection_rules').select('*').eq('is_active', true),
      ]);
      if (esc.error) throw esc.error;
      if (prot.error) throw prot.error;
      return {
        escalonamento: (esc.data ?? [])
          .map(paraRegraEscalonamento)
          .filter((r): r is RegraEscalonamento => r !== null),
        protecao: (prot.data ?? [])
          .map(paraRegraProtecao)
          .filter((r): r is RegraProtecaoMargem => r !== null),
      };
    },
    staleTime: 60_000,
  });
}

export interface ProdutoDoCatalogo {
  id: string;
  custoUnitario: number | null;
}

const escaparLike = (t: string) => t.replace(/[\\%_]/g, c => `\\${c}`);

/**
 * Acha o produto do catálogo a partir do que o vendedor digitou no item ("Produto ou SKU"):
 * primeiro SKU exato, depois nome igual (sem diferenciar maiúsculas). Sem acerto único, null —
 * a linha segue sem produto e só as regras globais valem para ela.
 */
export async function buscarProdutoPorNomeOuSku(
  termo: string
): Promise<ProdutoDoCatalogo | null> {
  const texto = termo.trim();
  if (!texto) return null;
  const porSku = await supabase
    .from('products')
    .select('id, default_cost')
    .eq('sku', texto)
    .is('deleted_at', null)
    .limit(2);
  if (porSku.error) throw porSku.error;
  let achados = porSku.data ?? [];
  if (achados.length === 0) {
    const porNome = await supabase
      .from('products')
      .select('id, default_cost')
      .ilike('name', escaparLike(texto))
      .is('deleted_at', null)
      .limit(2);
    if (porNome.error) throw porNome.error;
    achados = porNome.data ?? [];
  }
  if (achados.length !== 1) return null;
  const achado = achados[0];
  if (!achado) return null;
  const custo = achado.default_cost;
  return { id: achado.id, custoUnitario: custo == null ? null : Number(custo) };
}
