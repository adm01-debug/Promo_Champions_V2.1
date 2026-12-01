import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Invariantes do fluxo cotacao -> pedido.
 *
 * A view public.v_quote_to_sale_invariants existe desde
 * 20260710173448 e foi refinada em 20261005220000, com um campo `all_ok` que
 * resume tudo — mas NENHUM componente ou hook a lia: a unica ocorrencia de
 * "quote_to_sale_invariants" em src/ era o types.ts gerado. Ou seja, cotacao
 * virando pedido errado (numero duplicado, venda orfa, cotacao com mais de um
 * pedido, sequence atrasada) nao aparecia em lugar nenhum.
 *
 * A view e security_invoker: a RLS das tabelas base recorta as contagens, e os
 * numeros so fazem sentido para admin/manager — por isso o cartao vive no
 * painel /admin, que ja e guardado por <Admin>.
 */

export interface QuoteToSaleInvariants {
  /** Numeros de pedido repetidos. */
  duplicate_order_numbers: number;
  /** Vendas de origem quote_conversion/gift_store sem cotacao apontando para elas. */
  orphan_sales: number;
  /** Cotacoes com mais de um pedido. */
  quotes_with_multiple_orders: number;
  /** Ultimo valor da sequence de conversao. */
  orders_conversion_seq_last: number;
  /** Maior sufixo ORC- ja gravado em order_number. */
  max_orc_suffix: number;
  /** Quanto o sufixo passou da sequence (risco de numero duplicado no proximo). */
  sequence_gap: number;
  all_ok: boolean;
  checked_at: string;
}

/** Um problema por linha, com o rotulo que vai para a tela. */
export interface ProblemaInvariante {
  chave: keyof QuoteToSaleInvariants;
  rotulo: string;
  valor: number;
  detalhe: string;
}

const NUMERO = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

export function listarProblemas(dados: QuoteToSaleInvariants): ProblemaInvariante[] {
  const problemas: ProblemaInvariante[] = [];

  if (dados.duplicate_order_numbers > 0) {
    problemas.push({
      chave: 'duplicate_order_numbers',
      rotulo: 'Números de pedido duplicados',
      valor: dados.duplicate_order_numbers,
      detalhe: 'Dois pedidos com o mesmo número: faturamento e rastreio ficam ambíguos.',
    });
  }
  if (dados.orphan_sales > 0) {
    problemas.push({
      chave: 'orphan_sales',
      rotulo: 'Vendas órfãs de cotação',
      valor: dados.orphan_sales,
      detalhe:
        'Venda marcada como vinda de cotação, sem cotação apontando para ela. A conversão não fechou o vínculo.',
    });
  }
  if (dados.quotes_with_multiple_orders > 0) {
    problemas.push({
      chave: 'quotes_with_multiple_orders',
      rotulo: 'Cotações com mais de um pedido',
      valor: dados.quotes_with_multiple_orders,
      detalhe: 'A mesma cotação gerou pedidos repetidos: risco de cobrar duas vezes.',
    });
  }
  if (dados.sequence_gap > 0) {
    problemas.push({
      chave: 'sequence_gap',
      rotulo: 'Sequence de conversão atrasada',
      valor: dados.sequence_gap,
      detalhe:
        'O maior número ORC- já gravado passou da sequence: o próximo pedido pode nascer com número repetido.',
    });
  }

  return problemas;
}

export function useQuoteToSaleInvariants() {
  return useQuery({
    queryKey: ['admin-quote-to-sale-invariants'],
    queryFn: async (): Promise<QuoteToSaleInvariants | null> => {
      const { data, error } = await supabase
        .from('v_quote_to_sale_invariants')
        .select('*')
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;

      const linha = data as Record<string, unknown>;
      return {
        duplicate_order_numbers: NUMERO(linha.duplicate_order_numbers),
        orphan_sales: NUMERO(linha.orphan_sales),
        quotes_with_multiple_orders: NUMERO(linha.quotes_with_multiple_orders),
        orders_conversion_seq_last: NUMERO(linha.orders_conversion_seq_last),
        max_orc_suffix: NUMERO(linha.max_orc_suffix),
        sequence_gap: NUMERO(linha.sequence_gap),
        all_ok: linha.all_ok === true,
        checked_at: typeof linha.checked_at === 'string' ? linha.checked_at : '',
      };
    },
    // A view recalcula a cada consulta; 2 min evita refazer a varredura a cada
    // troca de aba sem esconder um problema que acabou de aparecer.
    staleTime: 120_000,
  });
}
