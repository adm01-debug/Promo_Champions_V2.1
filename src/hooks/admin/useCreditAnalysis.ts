/**
 * Fila da análise de crédito da primeira venda (regra da #761).
 *
 * O pedido nasce com `credit_status = 'aguardando_credito'`, a solicitação sai
 * por `credit_outbox` -> `credit-dispatch` e o veredito volta por
 * `receive-credit-decision`. Sem esta visão, um envio `dead` (callback do
 * Finance indisponível) ou um pedido parado só aparecia como um selo dentro do
 * detalhe do próprio pedido — nenhuma tela operacional mostrava a fila.
 *
 * Leitura: `orders` (RLS admin/gestor) e `credit_outbox` (policy
 * `credit_outbox_admin_read`). Nada é escrito aqui — a decisão é do Financeiro
 * e entra pelo endpoint autenticado `receive-credit-decision`.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type CreditOutboxStatus = 'pending' | 'processing' | 'delivered' | 'dead';

export interface PendingCreditOrder {
  id: string;
  order_number: string;
  total: number;
  created_at: string;
  client_name: string | null;
  client_cnpj: string | null;
  outbox_status: CreditOutboxStatus | null;
  outbox_attempts: number;
  outbox_last_error: string | null;
  outbox_next_attempt_at: string | null;
  outbox_delivered_at: string | null;
}

export interface CreditAnalysisTotals {
  awaiting: number;
  inFlight: number;
  delivered: number;
  failed: number;
}

export interface CreditAnalysis {
  orders: PendingCreditOrder[];
  totals: CreditAnalysisTotals;
}

interface OutboxRow {
  order_id: string;
  status: string;
  attempts: number | null;
  last_error: string | null;
  next_attempt_at: string | null;
  delivered_at: string | null;
}

const OUTBOX_COLUMNS =
  'order_id, status, attempts, last_error, next_attempt_at, delivered_at';

// Varios eventos por pedido; o mais recente (ordem desc) e o que vale.
function ultimoPorPedido(rows: OutboxRow[]): Map<string, OutboxRow> {
  const ultimo = new Map<string, OutboxRow>();
  for (const row of rows) {
    if (!ultimo.has(row.order_id)) ultimo.set(row.order_id, row);
  }
  return ultimo;
}

async function buscarOutbox(ids: string[]): Promise<OutboxRow[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('credit_outbox')
    .select(OUTBOX_COLUMNS)
    .in('order_id', ids)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as OutboxRow[];
}

/**
 * Conta o estado do envio de credito de TODOS os pedidos que tiveram evento,
 * nao so dos que ainda estao na fila. Antes disto "entregue" e "falhou" ficavam
 * zerados assim que o pedido saia de "aguardando_credito".
 */
export function contarCreditOutbox(
  outbox: OutboxRow[]
): Pick<CreditAnalysisTotals, 'inFlight' | 'delivered' | 'failed'> {
  const totais = { inFlight: 0, delivered: 0, failed: 0 };
  for (const row of ultimoPorPedido(outbox).values()) {
    if (row.status === 'dead') totais.failed += 1;
    else if (row.status === 'delivered') totais.delivered += 1;
    else totais.inFlight += 1;
  }
  return totais;
}

export async function fetchCreditAnalysis(): Promise<CreditAnalysis> {
  // Totais contam TODOS os pedidos que tiveram evento de credito, nao so os que
  // ainda estao na fila: senao "entregue" e "falhou" nunca saem de zero.
  const [filaRes, todosRes] = await Promise.all([
    supabase
      .from('orders')
      .select('id, order_number, total, created_at, clients(name, cnpj)')
      .eq('credit_status', 'aguardando_credito')
      .order('created_at', { ascending: true }),
    supabase.from('orders').select('id').not('credit_status', 'is', null),
  ]);

  if (filaRes.error) throw filaRes.error;
  const orders = filaRes.data;
  if (todosRes.error) throw todosRes.error;

  const todosOsIds = (todosRes.data ?? []).map(r => r.id);

  const rows = orders ?? [];
  const ids = rows.map(row => row.id);
  const outbox = await buscarOutbox(todosOsIds);
  const latest = ultimoPorPedido(outbox.filter(r => ids.includes(r.order_id)));

  const totals: CreditAnalysisTotals = {
    awaiting: rows.length,
    ...contarCreditOutbox(outbox),
  };

  const enriched = rows.map(row => {
    const client = Array.isArray(row.clients) ? row.clients[0] : row.clients;
    const item = latest.get(row.id);
    const status = (item?.status as CreditOutboxStatus | undefined) ?? null;

    return {
      id: row.id,
      order_number: row.order_number,
      total: Number(row.total),
      created_at: row.created_at,
      client_name: client?.name ?? null,
      client_cnpj: client?.cnpj ?? null,
      outbox_status: status,
      outbox_attempts: item?.attempts ?? 0,
      outbox_last_error: item?.last_error ?? null,
      outbox_next_attempt_at: item?.next_attempt_at ?? null,
      outbox_delivered_at: item?.delivered_at ?? null,
    } satisfies PendingCreditOrder;
  });

  return { orders: enriched, totals };
}

export function useCreditAnalysis() {
  return useQuery({
    queryKey: ['admin', 'credit-analysis'],
    queryFn: fetchCreditAnalysis,
    refetchInterval: 60_000,
    staleTime: 15_000,
  });
}
