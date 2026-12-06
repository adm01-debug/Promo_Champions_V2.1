import { useMemo } from 'react';
import { CS360OrdersDialog } from './CS360OrdersDialog';
import type {
  CS360AccountRow,
  CS360Order,
} from '@/hooks/customer-success/useCustomerSuccess360';
import { compararPedidos, nomeDoBucket, pedidoCombinaComFiltro } from './cs360HubUtils';
import type { StatusBucket } from './cs360HubUtils';

type Pedido = CS360Order;
type ContaOrdenavel = CS360AccountRow;

interface CS360OrdersPanelProps {
  orders: Pedido[];
  ordersByStatus: StatusBucket[];
  orderModalStatus: string | null;
  setOrderModalStatus: (s: string | null) => void;
  orderSearch: string;
  setOrderSearch: (s: string) => void;
  orderPage: number;
  setOrderPage: (p: number) => void;
  orderSortField: string;
  orderSortOrder: 'asc' | 'desc';
  toggleSort: (field: string) => void;
  accountById: Map<string, ContaOrdenavel>;
  itensPorPagina: number;
}

/**
 * Painel de pedidos por status: filtra pelo bucket clicado, aplica a busca e
 * a ordenação escolhidas e entrega só a página visível ao dialog. Extraído do
 * Hub para que os três cálculos não morem no corpo do componente principal.
 */
export function CS360OrdersPanel({
  orders,
  ordersByStatus,
  orderModalStatus,
  setOrderModalStatus,
  orderSearch,
  setOrderSearch,
  orderPage,
  setOrderPage,
  orderSortField,
  orderSortOrder,
  toggleSort,
  accountById,
  itensPorPagina,
}: CS360OrdersPanelProps) {
  const filtrados = useMemo(() => {
    if (!orderModalStatus) return [];
    return orders.filter(o =>
      pedidoCombinaComFiltro(o, orderModalStatus, orderSearch, accountById)
    );
  }, [orders, orderModalStatus, orderSearch, accountById]);

  const pagina = useMemo(() => {
    const ordenados = [...filtrados].sort(
      compararPedidos(orderSortField, orderSortOrder, accountById)
    );
    const inicio = (orderPage - 1) * itensPorPagina;
    return ordenados.slice(inicio, inicio + itensPorPagina);
  }, [filtrados, orderSortField, orderSortOrder, orderPage, itensPorPagina, accountById]);

  return (
    <CS360OrdersDialog
      open={orderModalStatus !== null}
      onOpenChange={aberto => {
        if (!aberto) setOrderModalStatus(null);
      }}
      statusName={nomeDoBucket(ordersByStatus, orderModalStatus)}
      orderSearch={orderSearch}
      setOrderSearch={setOrderSearch}
      orders={filtrados}
      accountById={accountById}
      orderSortField={orderSortField}
      orderSortOrder={orderSortOrder}
      toggleSort={toggleSort}
      sortedAndPaginatedOrders={pagina}
      orderPage={orderPage}
      setOrderPage={setOrderPage}
      totalPages={Math.ceil(filtrados.length / itensPorPagina)}
      ordersByStatus={ordersByStatus}
      orderModalStatus={orderModalStatus}
    />
  );
}
