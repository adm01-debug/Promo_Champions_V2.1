import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const from = vi.fn();
const insert = vi.fn();
const update = vi.fn();
const del = vi.fn();
const eq = vi.fn();
const toast = vi.fn();

let insertPedidoResult: {
  data: { id: string } | null;
  error: { message: string } | null;
};
let insertItensResult: { data: unknown; error: { message: string } | null };
let updateResult: { data: { id: string } | null; error: { message: string } | null };
let deleteResult: { data: { id: string }[] | null; error: { message: string } | null };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getUser: () => Promise.resolve({ data: { user: { id: 'user-1' } } }),
    },
    from: (table: string) => {
      from(table);
      let ehDelete = false;
      let ehInsert = false;
      const query = {
        insert: (payload: unknown) => {
          ehInsert = true;
          insert(table, payload);
          // O insert de itens não encadeia .select(): resolve direto.
          return {
            ...query,
            then: (resolve: (value: typeof insertItensResult) => unknown) =>
              Promise.resolve(insertItensResult).then(resolve),
          };
        },
        update: (payload: unknown) => {
          update(table, payload);
          return query;
        },
        delete: () => {
          ehDelete = true;
          del(table);
          return query;
        },
        eq: (col: string, val: unknown) => {
          eq(col, val);
          return query;
        },
        select: () => query,
        maybeSingle: () => Promise.resolve(ehInsert ? insertPedidoResult : updateResult),
        then: (resolve: (value: typeof deleteResult) => unknown) =>
          Promise.resolve(ehDelete ? deleteResult : { data: [], error: null }).then(
            resolve
          ),
      };
      return query;
    },
  },
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast }),
}));

const { useSupplierOrderMutations, totalDoPedido } = await import('./useSupplierOrders');

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return createElement(QueryClientProvider, { client }, children);
}

const itens = [
  { product_id: 'prod-1', quantity: 10, unit_price: 12.5 },
  { product_id: 'prod-2', quantity: 3, unit_price: 4.33 },
];

describe('useSupplierOrders — escritor de pedido de compra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client = new QueryClient({
      defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
    });
    insertPedidoResult = { data: { id: 'po-1' }, error: null };
    insertItensResult = { data: null, error: null };
    updateResult = { data: { id: 'po-1' }, error: null };
    deleteResult = { data: [{ id: 'po-1' }], error: null };
  });

  it('soma o total do pedido em centavos', () => {
    expect(totalDoPedido(itens)).toBe(137.99);
    expect(totalDoPedido([])).toBe(0);
  });

  it('grava o pedido em supplier_orders e os itens em supplier_order_items', async () => {
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useSupplierOrderMutations(), { wrapper });

    result.current.criarPedido({
      supplier_id: 'forn-1',
      order_number: ' PC-0001 ',
      expected_delivery: '2027-01-20',
      notes: '  60 dias  ',
      items: itens,
    });

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Pedido de compra registrado' })
      )
    );

    expect(from).toHaveBeenCalledWith('supplier_orders');
    expect(from).toHaveBeenCalledWith('supplier_order_items');
    expect(insert).toHaveBeenCalledWith('supplier_orders', {
      supplier_id: 'forn-1',
      order_number: 'PC-0001',
      expected_delivery: '2027-01-20',
      notes: '60 dias',
      total_amount: 137.99,
      status: 'pending',
      created_by: 'user-1',
    });
    expect(insert).toHaveBeenCalledWith('supplier_order_items', [
      {
        order_id: 'po-1',
        product_id: 'prod-1',
        quantity: 10,
        unit_price: 12.5,
        total_price: 125,
      },
      {
        order_id: 'po-1',
        product_id: 'prod-2',
        quantity: 3,
        unit_price: 4.33,
        total_price: 12.99,
      },
    ]);
    // Os dois painéis que já liam estas tabelas precisam recarregar.
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['bi-top-clients'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['prazo-pontualidade'] });
  });

  it('desfaz o pedido quando a gravação dos itens falha', async () => {
    insertItensResult = { data: null, error: { message: 'violates row-level security' } };
    const { result } = renderHook(() => useSupplierOrderMutations(), { wrapper });

    result.current.criarPedido({ supplier_id: 'forn-1', items: itens });

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({
        title: 'Erro',
        description: 'violates row-level security',
        variant: 'destructive',
      })
    );
    // Sem este rollback o pedido entraria no BI com total e sem produto nenhum.
    expect(del).toHaveBeenCalledWith('supplier_orders');
    expect(eq).toHaveBeenCalledWith('id', 'po-1');
  });

  it('recusa pedido sem item', async () => {
    const { result } = renderHook(() => useSupplierOrderMutations(), { wrapper });

    result.current.criarPedido({ supplier_id: 'forn-1', items: [] });

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({
        title: 'Erro',
        description: 'Inclua ao menos um item no pedido.',
        variant: 'destructive',
      })
    );
    expect(insert).not.toHaveBeenCalled();
  });

  it('registra a entrega carimbando actual_delivery e status entregue', async () => {
    const { result } = renderHook(() => useSupplierOrderMutations(), { wrapper });

    result.current.registrarEntrega({ id: 'po-1', actual_delivery: '2027-01-22' });

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Entrega registrada' })
      )
    );
    expect(update).toHaveBeenCalledWith('supplier_orders', {
      actual_delivery: '2027-01-22',
      status: 'delivered',
    });
  });

  it('avisa quando o RLS bloqueia a entrega em silêncio', async () => {
    updateResult = { data: null, error: null };
    const { result } = renderHook(() => useSupplierOrderMutations(), { wrapper });

    result.current.registrarEntrega({ id: 'po-1', actual_delivery: '2027-01-22' });

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({
        title: 'Erro',
        description: 'Sem permissão para registrar a entrega deste pedido.',
        variant: 'destructive',
      })
    );
  });

  it('avisa quando o RLS bloqueia a exclusão em silêncio', async () => {
    deleteResult = { data: [], error: null };
    const { result } = renderHook(() => useSupplierOrderMutations(), { wrapper });

    result.current.excluirPedido('po-1');

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({
        title: 'Erro',
        description: 'Sem permissão para excluir ou pedido já removido.',
        variant: 'destructive',
      })
    );
  });
});
