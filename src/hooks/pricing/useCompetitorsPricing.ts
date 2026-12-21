import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

/**
 * Preço de concorrente (public.competitors_pricing).
 *
 * POR QUE ISSO EXISTE: a tabela tinha leitor e nenhum escritor. O Radar de
 * Concorrência (src/components/pricing/CompetitorRadarCard.tsx) lê
 * `competitor_threats` de supabase/functions/pricing-intelligence/index.ts:291,
 * que cruza `competitors_pricing` com `products` e `competitors_registry` —
 * mas não existia nenhum caminho, nem UI nem importador, para registrar o
 * preço. Sem produtor o radar fica em "Sem ameaça" para sempre.
 *
 * A tabela é histórico: o radar usa o registro MAIS RECENTE por produto
 * (pricing-intelligence/index.ts:298-302). Corrigir um preço errado é
 * registrar de novo, não editar — por isso aqui só há leitura e inserção.
 */
export interface PrecoDeConcorrente {
  id: string;
  product_id: string | null;
  competitor_id: string | null;
  price: number;
  source_url: string | null;
  is_promotion: boolean | null;
  recorded_at: string | null;
  products: { name: string } | null;
  competitors_registry: { name: string } | null;
}

export interface NovoPrecoDeConcorrente {
  competitorId: string;
  productId: string;
  /** Texto do campo de preço, no formato que o usuário digita (1.234,56 ou 1234.56). */
  preco: string;
  sourceUrl?: string;
  isPromotion?: boolean;
}

export interface PayloadDePreco {
  competitor_id: string;
  product_id: string;
  price: number;
  source_url: string | null;
  is_promotion: boolean;
}

/**
 * Converte o que o usuário digitou no payload da tabela.
 * Aceita "1.234,56" (pt-BR) e "1234.56"; devolve null quando falta dado
 * obrigatório ou o preço não é um número maior que zero — quem chama decide a
 * mensagem, para a validação não depender de toast dentro do hook.
 */
export function montarPayloadDePreco(
  entrada: NovoPrecoDeConcorrente
): PayloadDePreco | null {
  if (!entrada.competitorId || !entrada.productId) return null;

  const bruto = entrada.preco.trim();
  if (!bruto) return null;
  // Formato pt-BR: ponto é separador de milhar, vírgula é decimal.
  const normalizado = bruto.includes(',')
    ? bruto.replace(/\./g, '').replace(',', '.')
    : bruto;
  const price = Number(normalizado);
  if (!Number.isFinite(price) || price <= 0) return null;

  const url = entrada.sourceUrl?.trim();
  return {
    competitor_id: entrada.competitorId,
    product_id: entrada.productId,
    // numeric(12,2) no banco: arredonda aqui para o usuário ver o que foi gravado.
    price: Math.round(price * 100) / 100,
    source_url: url ? url : null,
    is_promotion: entrada.isPromotion ?? false,
  };
}

/**
 * PostgREST devolve a relação aninhada como objeto ou como lista de um item,
 * conforme a inferência da chave estrangeira. Normaliza nos dois casos em vez
 * de forçar o tipo com asserção.
 */
function primeiro<T>(valor: T | T[] | null | undefined): T | null {
  if (Array.isArray(valor)) return valor[0] ?? null;
  return valor ?? null;
}

/** Últimos preços de concorrente registrados, com nome do produto e do concorrente. */
export function useCompetitorPrices(limite = 20) {
  return useQuery({
    queryKey: ['competitors-pricing', limite],
    queryFn: async (): Promise<PrecoDeConcorrente[]> => {
      const { data, error } = await supabase
        .from('competitors_pricing')
        .select(
          'id, product_id, competitor_id, price, source_url, is_promotion, recorded_at, products(name), competitors_registry(name)'
        )
        .order('recorded_at', { ascending: false })
        .limit(limite);
      if (error) throw error;
      return (data ?? []).map(linha => ({
        ...linha,
        price: Number(linha.price),
        products: primeiro(linha.products),
        competitors_registry: primeiro(linha.competitors_registry),
      }));
    },
    staleTime: 60_000,
  });
}

/**
 * Registra um preço de concorrente. Só admin/gestor: a policy de INSERT
 * (migration 20270134000000) usa `is_admin_or_manager`, e o trigger
 * `on_competitor_price_update` grava `price_alerts` com a mesma exigência.
 */
export function useRegistrarPrecoDeConcorrente() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (entrada: NovoPrecoDeConcorrente) => {
      const payload = montarPayloadDePreco(entrada);
      if (!payload) {
        throw new Error('Informe concorrente, produto e um preço maior que zero.');
      }
      const { data, error } = await supabase
        .from('competitors_pricing')
        .insert(payload)
        .select('id')
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['competitors-pricing'] });
      // O radar vem do edge pricing-intelligence: sem isto o card só mudaria
      // no próximo staleTime.
      qc.invalidateQueries({ queryKey: ['pricing-intelligence'] });
      toast.success('Preço de concorrente registrado');
    },
    onError: e =>
      toast.error(e instanceof Error ? e.message : 'Erro ao registrar o preço'),
  });
}
