import { PedirExcecaoComercial } from '@/components/orders/PedirExcecaoComercial';
import { useParametroOrcamento } from '@/hooks/comercial/useParametroOrcamento';
import type { Quote } from '@/hooks/useQuotes';
import { avisoDePedidoMinimo } from '@/lib/quotes/regrasDoOrcamento';

/**
 * Orçamento em rascunho abaixo do pedido mínimo: diz a regra e, quando ela barra o
 * envio, abre o pedido de exceção ao Coordenador Comercial (decisão de 26/12/2026).
 */
export function ExcecaoDePedidoMinimo({ quote }: { quote: Quote }) {
  const { data: parametro } = useParametroOrcamento();
  const aviso =
    quote.status === 'draft'
      ? avisoDePedidoMinimo(Number(quote.total_value), quote.currency ?? 'BRL', parametro)
      : null;
  if (!aviso) return null;

  return (
    <div className="space-y-2">
      <p role="status" className="text-xs text-status-warning">
        {aviso}
      </p>
      {parametro?.pedido_minimo_modo === 'bloquear' && (
        <PedirExcecaoComercial
          tipo="pedido_minimo"
          pedidoId={quote.id}
          numeroDoPedido={quote.quote_number ?? quote.title}
        />
      )}
    </div>
  );
}
