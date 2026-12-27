import { Route } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTime } from '@/components/orders/orderHelpers';
import { ETAPAS_DO_PEDIDO, usePedidoFatos } from '@/hooks/orders/usePedidoFatos';
import type { OrderItemRow } from '@/hooks/orders/useOrder';

interface Props {
  pedidoId: string;
  etapa: string | null | undefined;
  itens: OrderItemRow[];
}

/** Onde o pedido está nos outros setores, pelo que cada um avisou. */
export function EtapasDoPedidoCard({ pedidoId, etapa, itens }: Props) {
  const fatos = usePedidoFatos(pedidoId);
  const nome = new Map(itens.map(i => [i.id, i.product_name]));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-2">
            <Route className="h-4 w-4 text-primary" />
            Nos outros setores
          </span>
          {etapa && <Badge>{ETAPAS_DO_PEDIDO[etapa] ?? etapa}</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {fatos.isLoading && <Skeleton className="h-10 w-full" />}
        {fatos.isError && (
          <div role="alert" className="space-y-2">
            <p className="text-destructive">
              Não foi possível carregar os avisos dos setores.
            </p>
            <Button size="sm" variant="outline" onClick={() => fatos.refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        {fatos.isSuccess && fatos.data.length === 0 && (
          <p className="text-muted-foreground">
            Nenhum setor avisou nada deste pedido ainda.
          </p>
        )}
        {!!fatos.data?.length && (
          <ol className="space-y-2">
            {fatos.data.map(f => (
              <li key={f.id} className="border-l-2 border-primary/40 pl-3">
                <p className="font-medium">{f.titulo}</p>
                {f.detalhe && <p className="text-muted-foreground">{f.detalhe}</p>}
                {f.itens.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {f.itens
                      .map(i =>
                        [i.quantidade, nome.get(i.id) ?? 'item do pedido']
                          .filter(v => v !== null)
                          .join(' × ')
                      )
                      .join(', ')}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(f.quando)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
