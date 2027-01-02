import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatBRL } from './orderHelpers';
import { QuemGrava } from './QuemGrava';
import type { OrderItemRow } from '@/hooks/orders/useOrder';

// O item do pedido traz a personalização copiada do orçamento (Gifts). Quando o
// orçamento não trouxe, não aparece nada — nunca se inventa técnica ou cor.
function personalizacaoDoItem(item: OrderItemRow): string | null {
  const partes: string[] = [];
  if (item.color_name) partes.push(`Cor: ${item.color_name}`);
  if (item.tamanho) partes.push(`Tamanho: ${item.tamanho}`);
  if (item.tecnica) partes.push(`Técnica: ${item.tecnica}`);
  if (item.local_aplicacao) partes.push(`Local: ${item.local_aplicacao}`);
  if (item.quantidade_personalizada)
    partes.push(`${item.quantidade_personalizada} personalizadas`);
  if (item.numero_cores) partes.push(`${item.numero_cores} ${item.numero_cores === 1 ? 'cor' : 'cores'}`);
  if (item.grupo_producao) partes.push(`Grupo de produção: ${item.grupo_producao}`);
  return partes.length > 0 ? partes.join(' · ') : null;
}

/** Com `pedidoId`, cada item também diz quem grava. */
export function OrderItemsCard({
  items,
  pedidoId,
}: {
  items: OrderItemRow[];
  pedidoId?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Itens do pedido</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhum item neste pedido.</p>
        )}
        {items.map(item => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-4 border-b border-border/40 pb-3 last:border-0 last:pb-0"
          >
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{item.product_name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {item.quantity} × {formatBRL(item.unit_price)}
              </p>
              {personalizacaoDoItem(item) && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {personalizacaoDoItem(item)}
                </p>
              )}
              {pedidoId && <QuemGrava pedidoId={pedidoId} itemId={item.id} />}
            </div>
            <p className="font-display font-semibold tabular-nums">
              {formatBRL(item.quantity * item.unit_price)}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
