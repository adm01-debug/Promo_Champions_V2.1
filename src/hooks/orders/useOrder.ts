import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { CreditStatus, OrderStatus } from '@/components/orders/orderHelpers';

export interface OrderRow {
  id: string;
  user_id: string | null;
  order_number: string;
  status: OrderStatus;
  subtotal: number;
  shipping: number;
  total: number;
  cancellation_reason: string | null;
  notes: string | null;
  // Vínculos usados pelo rastreio em trilhas (venda de origem e cotação).
  quote_id?: string | null;
  metadata?: Record<string, unknown> | null;
  // Análise de crédito da 1ª venda — opcionais até o types-sync regenerar types.ts.
  credit_status?: CreditStatus | null;
  credit_limit_approved?: number | null;
  credit_max_installments?: number | null;
  credit_notes?: string | null;
  credit_decided_at?: string | null;
  // Condições que o Financeiro define na aprovação; o modo fiscal ele pode mudar depois.
  credit_refusal_reason?: string | null;
  sinal_percentual?: number | null;
  sinal_valor?: number | null;
  /** Quando o Financeiro confirmou que o sinal caiu. Nulo = cobrado e n?o pago. */
  sinal_pago_em?: string | null;
  modo_fiscal?: string | null;
  modo_fiscal_versao?: number | null;
  modo_fiscal_em?: string | null;
  modo_fiscal_motivo?: string | null;
  /** Valor que o Champions não conhece, como veio do Financeiro. */
  modo_fiscal_a_conferir?: string | null;
  // Etapa nos outros setores, calculada no banco pelos avisos recebidos.
  etapa?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  // Personalização copiada do orçamento (Gifts) na criação do item.
  // Opcionais até o types-sync regenerar types.ts.
  sku?: string | null;
  color_name?: string | null;
  tamanho?: string | null;
  tecnica?: string | null;
  local_aplicacao?: string | null;
  quantidade_personalizada?: number | null;
  // Grupo de produção (P18/DD-61) e número de cores da gravação: vêm do orçamento.
  // Item sem grupo entra como "pronta-entrega liso a confirmar".
  grupo_producao?: string | null;
  numero_cores?: number | null;
  // Lista das gravações do item (técnica, local, cores, quantidade).
  gravacoes?: GravacaoDoItem[] | null;
}

export interface GravacaoDoItem {
  tecnica?: string | null;
  local?: string | null;
  cores?: number | null;
  quantidade?: number | null;
  gravacao_externa?: boolean | null;
}

export interface OrderEventRow {
  id: string;
  order_id: string;
  status: OrderStatus;
  description: string | null;
  created_at: string;
}

interface OrderDetail {
  order: OrderRow;
  items: OrderItemRow[];
  events: OrderEventRow[];
}

export function useOrder(orderId: string | undefined) {
  return useQuery({
    queryKey: ['order', orderId],
    enabled: !!orderId,
    queryFn: async (): Promise<OrderDetail | null> => {
      if (!orderId) return null;

      // A visibilidade é definida no banco por RLS (dono, vendedor atribuído ou gestão).
      // Um filtro adicional por user_id faria gestores e vendedores perderem pedidos autorizados.
      const { data: order, error: orderErr } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .maybeSingle();

      if (orderErr) throw orderErr;
      if (!order) return null;

      const [{ data: items, error: itemsErr }, { data: events, error: eventsErr }] =
        await Promise.all([
          supabase
            .from('order_items')
            .select('*')
            .eq('order_id', orderId)
            .order('created_at'),
          supabase
            .from('order_status_events')
            .select('*')
            .eq('order_id', orderId)
            .order('created_at'),
        ]);

      if (itemsErr) throw itemsErr;
      if (eventsErr) throw eventsErr;

      return {
        order: order as OrderRow,
        items: (items ?? []) as OrderItemRow[],
        events: (events ?? []) as OrderEventRow[],
      };
    },
  });
}
