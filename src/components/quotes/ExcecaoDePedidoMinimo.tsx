// domain-boundary-ok: mesmo pedido de exceção que o pedido já usa para frete e prazo.
import { PedirExcecaoComercial } from '@/components/orders/PedirExcecaoComercial';
import { useParametroOrcamento } from '@/hooks/comercial/useParametroOrcamento';
import type { Quote } from '@/hooks/useQuotes';
import { avisoDePedidoMinimo } from '@/lib/quotes/regrasDoOrcamento';

/** Depois destas situações não há mais o que liberar. */
const ENCERRADO = ['converted', 'rejected'];

/**
 * Orçamento abaixo do pedido mínimo: diz a regra e, quando ela barra, abre o pedido de
 * autorização ao Coordenador Comercial ou à Coordenação do Financeiro. Vale até virar
 * pedido, porque a mesma exceção libera o envio e a confirmação.
 */
export function ExcecaoDePedidoMinimo({
  quote,
  pedindo,
  onPedindoChange,
}: {
  quote: Quote;
  pedindo?: boolean;
  onPedindoChange?: (pedindo: boolean) => void;
}) {
  const { data: parametro } = useParametroOrcamento();
  const barra = parametro?.pedido_minimo_modo === 'bloquear';
  const aberto = barra
    ? !quote.sale_id && !ENCERRADO.includes(quote.status)
    : quote.status === 'draft';
  const aviso = aberto
    ? avisoDePedidoMinimo(
        Number(quote.total_value),
        quote.currency ?? 'BRL',
        parametro,
        quote.exchange_rate
      )
    : null;
  if (!aviso) return null;

  return (
    <div className="space-y-2">
      <p role="status" className="text-xs text-status-warning">
        {aviso}
      </p>
      {barra && (
        <PedirExcecaoComercial
          tipo="pedido_minimo"
          pedidoId={quote.id}
          numeroDoPedido={quote.quote_number ?? quote.title}
          aberto={pedindo}
          onAbertoChange={onPedindoChange}
        />
      )}
    </div>
  );
}
