import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useParametroOrcamento } from '@/hooks/comercial/useParametroOrcamento';
import {
  buscarExcecoesDoPedido,
  chaveDaExcecaoDoPedido,
} from '@/hooks/comercial/usePedirExcecaoComercial';
import type { Quote } from '@/hooks/useQuotes';
import {
  avisoDePedidoMinimo,
  situacaoDoPedidoMinimo,
} from '@/lib/quotes/regrasDoOrcamento';

/**
 * Antes de enviar ou converter: diz se segue, se falta pedir a autorização (com o motivo
 * do vendedor) ou se já está esperando. Sem conseguir ler, segue: o banco confere.
 */
export function useSituacaoDoPedidoMinimo() {
  const qc = useQueryClient();
  const { data: parametro } = useParametroOrcamento();

  return useCallback(
    async (quote: Quote) => {
      const abaixo =
        avisoDePedidoMinimo(
          Number(quote.total_value),
          quote.currency ?? 'BRL',
          parametro,
          quote.exchange_rate
        ) !== null;
      if (situacaoDoPedidoMinimo(abaixo, parametro, []) === 'segue') return 'segue';
      try {
        const excecoes = await qc.fetchQuery({
          queryKey: chaveDaExcecaoDoPedido('pedido_minimo', quote.id),
          queryFn: () => buscarExcecoesDoPedido('pedido_minimo', quote.id),
          staleTime: 0,
        });
        return situacaoDoPedidoMinimo(abaixo, parametro, excecoes);
      } catch {
        return 'segue';
      }
    },
    [qc, parametro]
  );
}
