/**
 * @module useSupplierOrders
 * Leitura e escrita de pedido de compra ao fornecedor (`supplier_orders` e
 * `supplier_order_items`).
 *
 * As duas tabelas já tinham leitor em produção — `bi_compras_por_fornecedor`
 * (painel de BI, src/hooks/bi/useBITopClients.ts) e o bloco de fornecedor de
 * `prazo_pontualidade_painel` (src/hooks/comercial/useComercialPoliticas.ts) —
 * mas nenhum ponto do sistema gravava nelas, então os dois painéis exibiam zero
 * como se fosse dado real. Este hook é o escritor que faltava.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

/** Valores aceitos por supplier_orders_status_check (supabase/schema.sql:5900). */
export type SupplierOrderStatus =
  'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface SupplierOrderItem {
  id: string;
  product_id: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  products: { name: string } | null;
}

export interface SupplierOrder {
  id: string;
  order_number: string | null;
  status: string | null;
  total_amount: number;
  order_date: string | null;
  expected_delivery: string | null;
  actual_delivery: string | null;
  notes: string | null;
  supplier_id: string | null;
  suppliers: { name: string } | null;
  supplier_order_items: SupplierOrderItem[];
}

export interface NovoItemDePedido {
  product_id: string;
  quantity: number;
  unit_price: number;
}

export interface NovoPedidoDeCompra {
  supplier_id: string;
  order_number?: string | null;
  expected_delivery?: string | null;
  notes?: string | null;
  items: NovoItemDePedido[];
}

const SELECT_PEDIDO = `
  id, order_number, status, total_amount, order_date, expected_delivery,
  actual_delivery, notes, supplier_id,
  suppliers (name),
  supplier_order_items (id, product_id, quantity, unit_price, total_price, products (name))
`;

/** Arredonda para centavos: numeric(12,2) no banco não aceita mais casas. */
function emCentavos(valor: number): number {
  return Math.round(valor * 100) / 100;
}

export function totalDoPedido(items: NovoItemDePedido[]): number {
  return emCentavos(
    items.reduce((soma, item) => soma + emCentavos(item.quantity * item.unit_price), 0)
  );
}

export function useSupplierOrderList() {
  return useQuery({
    queryKey: ['supplier-orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('supplier_orders')
        .select(SELECT_PEDIDO)
        .order('order_date', { ascending: false });

      if (error) throw error;
      // Mapeamento explícito em vez de cast: o embed devolve `suppliers` e
      // `products` como objeto ou null, e a tela só usa estes campos.
      return (data ?? []).map((linha): SupplierOrder => ({
        id: linha.id,
        order_number: linha.order_number,
        status: linha.status,
        total_amount: Number(linha.total_amount),
        order_date: linha.order_date,
        expected_delivery: linha.expected_delivery,
        actual_delivery: linha.actual_delivery,
        notes: linha.notes,
        supplier_id: linha.supplier_id,
        suppliers: linha.suppliers ? { name: linha.suppliers.name } : null,
        supplier_order_items: (linha.supplier_order_items ?? []).map(item => ({
          id: item.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
          total_price: Number(item.total_price),
          products: item.products ? { name: item.products.name } : null,
        })),
      }));
    },
  });
}

export function useSupplierOrderMutations() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const invalidarPaineis = () => {
    queryClient.invalidateQueries({ queryKey: ['supplier-orders'] });
    // bi_compras_por_fornecedor e prazo_pontualidade_painel agregam estas
    // mesmas linhas: sem invalidar, o painel segue mostrando o total antigo.
    queryClient.invalidateQueries({ queryKey: ['bi-top-clients'] });
    queryClient.invalidateQueries({ queryKey: ['prazo-pontualidade'] });
  };

  const criarPedido = useMutation({
    mutationFn: async (pedido: NovoPedidoDeCompra) => {
      if (pedido.items.length === 0) {
        throw new Error('Inclua ao menos um item no pedido.');
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: criado, error: erroPedido } = await supabase
        .from('supplier_orders')
        .insert({
          supplier_id: pedido.supplier_id,
          order_number: pedido.order_number?.trim() || null,
          expected_delivery: pedido.expected_delivery || null,
          notes: pedido.notes?.trim() || null,
          total_amount: totalDoPedido(pedido.items),
          status: 'pending' satisfies SupplierOrderStatus,
          created_by: user?.id ?? null,
        })
        .select('id')
        .maybeSingle();

      if (erroPedido) throw erroPedido;
      // RLS de INSERT exige admin/gestor e bloqueia devolvendo 0 linhas:
      // sem esta guarda o toast de sucesso mentiria.
      if (!criado) throw new Error('Sem permissão para registrar pedido de compra.');

      const { error: erroItens } = await supabase.from('supplier_order_items').insert(
        pedido.items.map(item => ({
          order_id: criado.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: emCentavos(item.unit_price),
          total_price: emCentavos(item.quantity * item.unit_price),
        }))
      );

      if (erroItens) {
        // Pedido sem item entra no BI com total mas sem produto nenhum:
        // desfaz para o painel não contar compra fantasma.
        await supabase.from('supplier_orders').delete().eq('id', criado.id);
        throw erroItens;
      }

      return criado.id;
    },
    onSuccess: () => {
      toast({
        title: 'Pedido de compra registrado',
        description: 'O pedido já entra no painel de compras por fornecedor.',
      });
      invalidarPaineis();
    },
    onError: error => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });

  const registrarEntrega = useMutation({
    mutationFn: async ({
      id,
      actual_delivery,
    }: {
      id: string;
      actual_delivery: string;
    }) => {
      const { data, error } = await supabase
        .from('supplier_orders')
        .update({
          actual_delivery,
          status: 'delivered' satisfies SupplierOrderStatus,
        })
        .eq('id', id)
        .select('id')
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error('Sem permissão para registrar a entrega deste pedido.');
      return data.id;
    },
    onSuccess: () => {
      toast({
        title: 'Entrega registrada',
        description: 'A pontualidade do fornecedor foi recalculada.',
      });
      invalidarPaineis();
    },
    onError: error => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });

  const excluirPedido = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('supplier_orders')
        .delete()
        .eq('id', id)
        .select('id');

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Sem permissão para excluir ou pedido já removido.');
      }
    },
    onSuccess: () => {
      toast({ title: 'Pedido de compra removido' });
      invalidarPaineis();
    },
    onError: error => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });

  return {
    criarPedido: criarPedido.mutate,
    registrarEntrega: registrarEntrega.mutate,
    excluirPedido: excluirPedido.mutate,
    isCriandoPedido: criarPedido.isPending,
    isRegistrandoEntrega: registrarEntrega.isPending,
    isExcluindoPedido: excluirPedido.isPending,
  };
}
