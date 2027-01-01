import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Package, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BackButton } from '@/components/navigation/BackButton';
import { AlteracaoPedidoCard } from '@/components/orders/AlteracaoPedidoCard';
import { CancelamentoPedidoCard } from '@/components/orders/CancelamentoPedidoCard';
import { CondicoesDoFinanceiroCard } from '@/components/orders/CondicoesDoFinanceiroCard';
import { DadosDosSetoresCard } from '@/components/orders/DadosDosSetoresCard';
import { OrderStatusTimeline } from '@/components/orders/OrderStatusTimeline';
import { OrderTrackingBoard } from '@/components/orders/OrderTrackingBoard';
import { OrderItemsCard } from '@/components/orders/OrderItemsCard';
import { OrderSummaryCard } from '@/components/orders/OrderSummaryCard';
import { AmostraOrcamentoCard } from '@/components/orders/AmostraOrcamentoCard';
import { EnvioParcialCard } from '@/components/orders/EnvioParcialCard';
import { EtapasDoPedidoCard } from '@/components/orders/EtapasDoPedidoCard';
import { PedirExcecaoComercial } from '@/components/orders/PedirExcecaoComercial';
import { useOrder } from '@/hooks/orders/useOrder';
import { useOrderNps } from '@/hooks/orders/useOrderNps';
import { useOrderTrackingDetail } from '@/hooks/orders/useOrderTracking';
import {
  formatDateTime,
  statusLabel,
  statusTone,
} from '@/components/orders/orderHelpers';
import { PageHeader } from '@/components/shared/PageHeader';

export default function AcompanhamentoPedidoDetalhe() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError } = useOrder(id);
  const order = data?.order;
  const nps = useOrderNps(order?.metadata, order?.quote_id ?? null);
  // `useOrder` lê só a tabela `orders` (select('*')), que não traz o nome do
  // cliente. Quem chega do card de acompanhamento já viu esse nome, então o
  // detalhe o busca pela mesma projeção da listagem, consultando por id.
  const rastreio = useOrderTrackingDetail(id);

  return (
    <div className="container mx-auto max-w-5xl px-4 py-6 space-y-6">
      <Helmet>
        <title>
          {order ? `Pedido #${order.order_number}` : 'Pedido'} | Acompanhamento
        </title>
        <meta
          name="description"
          content="Consulte os status, itens e eventos efetivamente registrados para este pedido."
        />
      </Helmet>

      <BackButton
        label="Voltar para Acompanhamento"
        fallbackPath="/acompanhamento-pedidos"
      />

      {isLoading && <OrderDetailSkeleton />}

      {!isLoading && isError && (
        <Card>
          <CardHeader>
            <CardTitle>Não foi possível carregar o pedido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              O pedido pode existir, mas os detalhes não puderam ser consultados agora.
            </p>
            <Button asChild>
              <Link to="/acompanhamento-pedidos">Voltar para acompanhamento</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && (!order || !data) && (
        <Card>
          <CardHeader>
            <CardTitle>Pedido não encontrado</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Este pedido não existe, não está mais disponível ou você não tem permissão
              para visualizá-lo. Pedido marcado como teste só abre para o administrador,
              com “Mostrar demonstração” ligada em Configurações.
            </p>
            <Button asChild>
              <Link to="/acompanhamento-pedidos">Ver acompanhamento</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && data && order && (
        <>
          <PageHeader
            title={
              <>
                <Package className="h-5 w-5 text-primary" />
                Pedido #{order.order_number}
              </>
            }
            titleClassName="flex items-center gap-2 font-display"
            subtitle={
              <>
                {rastreio.isLoading ? (
                  <Skeleton className="mt-1 h-4 w-44" />
                ) : (
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" />
                    {rastreio.isError
                      ? 'Cliente não carregado'
                      : (rastreio.data?.clientName ?? 'Cliente não informado')}
                  </p>
                )}
                <p className="text-sm text-muted-foreground mt-1">
                  Criado em {formatDateTime(order.created_at)} · Última atualização em{' '}
                  {formatDateTime(order.updated_at)}
                </p>
              </>
            }
            actions={
              <Badge variant={statusTone(order.status)} size="lg">
                {statusLabel(order.status)}
              </Badge>
            }
          />

          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Status do pedido</CardTitle>
                </CardHeader>
                <CardContent>
                  <OrderStatusTimeline
                    currentStatus={order.status}
                    events={data.events}
                    cancellationReason={order.cancellation_reason}
                  />
                </CardContent>
              </Card>

              <EtapasDoPedidoCard
                pedidoId={order.id}
                etapa={order.etapa}
                itens={data.items}
              />

              <OrderTrackingBoard
                status={order.status}
                events={data.events}
                nps={nps.data ?? null}
              />
            </div>

            <div className="space-y-6">
              <OrderItemsCard items={data.items} pedidoId={order.id} />
              <OrderSummaryCard
                subtotal={Number(order.subtotal)}
                shipping={Number(order.shipping)}
                total={Number(order.total)}
              />
              <CondicoesDoFinanceiroCard pedido={order} />
              <DadosDosSetoresCard pedidoId={order.id} />
              <EnvioParcialCard
                pedidoId={order.id}
                statusDoPedido={order.status}
                itens={data.items}
              />
              <AmostraOrcamentoCard
                pedidoId={order.id}
                statusDoPedido={order.status}
                itens={data.items}
              />
              <PedirExcecaoComercial
                tipo="prazo"
                pedidoId={order.id}
                numeroDoPedido={order.order_number}
              />
              <PedirExcecaoComercial
                tipo="frete"
                pedidoId={order.id}
                numeroDoPedido={order.order_number}
              />
              <AlteracaoPedidoCard pedido={order} itens={data.items} />
              <CancelamentoPedidoCard pedidoId={order.id} />
              {order.notes && (
                <Card>
                  <CardHeader>
                    <CardTitle>Observações registradas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm whitespace-pre-wrap">{order.notes}</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-7 w-28" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Skeleton className="h-96 rounded-xl" />
        <div className="space-y-6">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
