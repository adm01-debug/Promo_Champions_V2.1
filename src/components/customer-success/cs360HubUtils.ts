/**
 * Cálculos e persistência do CS 360 Hub. A categorização de status, a ordenação
 * e a validação de intervalo viviam duplicadas dentro do componente; aqui têm
 * uma definição só e podem ser testadas isoladamente.
 */
import { useEffect, Dispatch, SetStateAction } from 'react';
import { endOfDay, format, isAfter, parseISO, startOfDay, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export type BucketPedido = 'delivered' | 'cancelled' | 'pending';

export function bucketDoPedido(status: string | null | undefined): BucketPedido {
  if (status === 'paid' || status === 'delivered') return 'delivered';
  if (status === 'cancelled') return 'cancelled';
  return 'pending';
}

type Ordenavel = Record<string, unknown> & {
  order_number?: number | string | null;
  account_id?: string | null;
  client_name?: string | null;
};

export function compararPedidos<T extends object>(
  campo: string,
  ordem: 'asc' | 'desc',
  accountById: Map<string, { name?: string | null }>
) {
  const sinal = ordem === 'asc' ? 1 : -1;
  return (a: T, b: T): number => {
    const pa = a as Ordenavel;
    const pb = b as Ordenavel;
    let valA = pa[campo] as string | number;
    let valB = pb[campo] as string | number;
    if (campo === 'account_name') {
      valA = accountById.get(pa.account_id ?? '')?.name || pa.client_name || '';
      valB = accountById.get(pb.account_id ?? '')?.name || pb.client_name || '';
    }
    if (valA < valB) return -sinal;
    if (valA > valB) return sinal;
    return 0;
  };
}

export interface EstadoCs360 {
  period: string;
  startDate: string;
  endDate: string;
  orderModalStatus: string | null;
  orderSearch: string;
  orderPage: number;
  orderSortField: string;
  orderSortOrder: 'asc' | 'desc';
}

export function usePersistirEstadoCs360(chave: string, estado: EstadoCs360) {
  const { period, startDate, endDate, orderModalStatus, orderSearch, orderPage } = estado;
  const { orderSortField, orderSortOrder } = estado;

  useEffect(() => {
    localStorage.setItem(`${chave}_period`, period);
  }, [chave, period]);
  useEffect(() => {
    localStorage.setItem(`${chave}_startDate`, startDate);
  }, [chave, startDate]);
  useEffect(() => {
    localStorage.setItem(`${chave}_endDate`, endDate);
  }, [chave, endDate]);
  useEffect(() => {
    if (orderModalStatus) localStorage.setItem(`${chave}_modalStatus`, orderModalStatus);
    else localStorage.removeItem(`${chave}_modalStatus`);
  }, [chave, orderModalStatus]);
  useEffect(() => {
    localStorage.setItem(`${chave}_orderSearch`, orderSearch);
  }, [chave, orderSearch]);
  useEffect(() => {
    localStorage.setItem(`${chave}_orderPage`, orderPage.toString());
  }, [chave, orderPage]);
  useEffect(() => {
    localStorage.setItem(`${chave}_sortField`, orderSortField);
  }, [chave, orderSortField]);
  useEffect(() => {
    localStorage.setItem(`${chave}_sortOrder`, orderSortOrder);
  }, [chave, orderSortOrder]);
}

export type StatusBucket = {
  count: number;
  value: number;
  color: string;
  status: string;
  key: string;
};

export function contarPedidosPorStatus(
  orders: Array<{ status?: string | null; total?: number | string | null }>
): StatusBucket[] {
  const statusMap: Record<string, StatusBucket> = {
    delivered: {
      status: 'Pago/Entregue',
      count: 0,
      value: 0,
      color: 'text-success',
      key: 'delivered',
    },
    pending: {
      status: 'Pendente',
      count: 0,
      value: 0,
      color: 'text-warning',
      key: 'pending',
    },
    cancelled: {
      status: 'Cancelado',
      count: 0,
      value: 0,
      color: 'text-destructive',
      key: 'cancelled',
    },
  };

  orders.forEach(o => {
    const bucket = bucketDoPedido(o.status);
    const entry = statusMap[bucket];
    if (!entry) return;
    entry.count += 1;
    entry.value += Number(o.total);
  });

  return Object.values(statusMap);
}

type Toast = (args: {
  title: string;
  description: string;
  variant?: 'default' | 'destructive';
}) => void;

/**
 * Valida o intervalo de datas escolhido no filtro. Sai do componente para que
 * a mesma regra (início nunca depois do fim) não precise ser relida no meio do
 * corpo do Hub.
 */
export function useDateRangeValidation({
  startDate,
  endDate,
  setStartDate,
  setEndDate,
  toast,
}: {
  startDate: string;
  endDate: string;
  setStartDate: Dispatch<SetStateAction<string>>;
  setEndDate: Dispatch<SetStateAction<string>>;
  toast: Toast;
}) {
  const handleDateChange = (type: 'start' | 'end', value: string) => {
    if (!value) {
      if (type === 'start') setStartDate('');
      else setEndDate('');
      return;
    }

    const selectedDate = parseISO(value);
    if (type === 'start') {
      if (endDate && isAfter(selectedDate, endOfDay(parseISO(endDate)))) {
        toast({
          title: 'Intervalo inválido',
          description: 'A data inicial não pode ser posterior à data final.',
          variant: 'destructive',
        });
        return;
      }
      setStartDate(value);
    } else {
      if (startDate && isAfter(startOfDay(parseISO(startDate)), selectedDate)) {
        toast({
          title: 'Intervalo inválido',
          description: 'A data final não pode ser anterior à data inicial.',
          variant: 'destructive',
        });
        return;
      }
      setEndDate(value);
    }
  };

  return { handleDateChange };
}

type PedidoFiltravel = {
  status?: string | null;
  order_number?: number | string | null;
  account_id?: string | null;
  client_name?: string | null;
};

/**
 * Regra única de "este pedido aparece no modal de status?": pertence ao bucket
 * clicado e, havendo busca, casa por número do pedido ou nome da conta.
 */
export function pedidoCombinaComFiltro(
  o: PedidoFiltravel,
  statusBucket: string | null,
  busca: string,
  accountById: Map<string, { name?: string | null }>
): boolean {
  if (bucketDoPedido(o.status) !== statusBucket) return false;

  const termo = busca.trim().toLowerCase();
  if (!termo) return true;

  const orderNum = o.order_number?.toString().toLowerCase() || '';
  const accountName = (
    accountById.get(o.account_id ?? '')?.name ||
    o.client_name ||
    ''
  ).toLowerCase();
  return orderNum.includes(termo) || accountName.includes(termo);
}

export interface CoorteRetencao {
  month: string;
  retained: number;
  churned: number;
  revenue: number;
}

/**
 * Coortes dos últimos 12 meses pela data do primeiro pedido de cada conta,
 * separando retidas (health_v2 >= 50) de perdidas e somando o ARR da conta.
 */
export function montarCoortesDeRetencao(
  accounts: Array<{
    id: string;
    created_at?: string | null;
    health_v2?: number | null;
    annual_revenue?: number | null;
  }>,
  orders: Array<{
    account_id?: string | null;
    user_id?: string | null;
    created_at: string;
  }>
): CoorteRetencao[] {
  const cohorts: Record<string, CoorteRetencao> = {};
  const firstOrderMap = new Map<string, string>();

  orders.forEach(o => {
    const accId = o.account_id || o.user_id;
    if (!accId) return;
    const currentFirst = firstOrderMap.get(accId);
    if (!currentFirst || isAfter(parseISO(currentFirst), parseISO(o.created_at))) {
      firstOrderMap.set(accId, o.created_at);
    }
  });

  accounts.forEach(a => {
    const firstDate = firstOrderMap.get(a.id) || a.created_at;
    if (!firstDate) return;

    const month = format(startOfMonth(parseISO(firstDate)), 'MMM yy', { locale: ptBR });
    if (!cohorts[month]) cohorts[month] = { month, retained: 0, churned: 0, revenue: 0 };

    if ((a.health_v2 ?? 0) >= 50) cohorts[month].retained += 1;
    else cohorts[month].churned += 1;

    cohorts[month].revenue += a.annual_revenue || 0;
  });

  return Object.values(cohorts)
    .sort((a, b) => {
      const dateA = parseISO(`01 ${a.month.replace(' ', ' 20')}`);
      const dateB = parseISO(`01 ${b.month.replace(' ', ' 20')}`);
      return dateA.getTime() - dateB.getTime();
    })
    .slice(-12);
}

/** Ordena uma série mensal ('Mmm yy') cronologicamente e mantém os 12 últimos pontos. */
export function ordenarSerieMensal<T extends { name: string }>(serie: T[]): T[] {
  return serie
    .sort((a, b) => {
      const dateA = parseISO(`01 ${a.name.replace(' ', ' 20')}`);
      const dateB = parseISO(`01 ${b.name.replace(' ', ' 20')}`);
      return dateA.getTime() - dateB.getTime();
    })
    .slice(-12);
}

/** Rótulo ('Pago/Entregue', 'Pendente', 'Cancelado') do bucket clicado. */
export function nomeDoBucket(buckets: StatusBucket[], chave: string | null): string {
  return buckets.find(b => b.key === chave)?.status || '';
}
