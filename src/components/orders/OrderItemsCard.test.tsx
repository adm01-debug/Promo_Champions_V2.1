import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrderItemsCard } from './OrderItemsCard';
import type { OrderItemRow } from '@/hooks/orders/useOrder';

function item(extra: Partial<OrderItemRow> = {}): OrderItemRow {
  return {
    id: 'i1',
    order_id: 'o1',
    product_name: 'Garrafa esportiva',
    quantity: 150,
    unit_price: 23.93,
    ...extra,
  };
}

describe('OrderItemsCard', () => {
  it('mostra cor, técnica, local e quantidade personalizada do item', () => {
    render(
      <OrderItemsCard
        items={[
          item({
            color_name: 'AZUL CLARO',
            tecnica: 'Fiber Laser | Plana',
            local_aplicacao: 'Lado A',
            quantidade_personalizada: 150,
          }),
        ]}
      />,
    );

    expect(screen.getByText(/Cor: AZUL CLARO/)).toBeTruthy();
    expect(screen.getByText(/Técnica: Fiber Laser \| Plana/)).toBeTruthy();
    expect(screen.getByText(/Local: Lado A/)).toBeTruthy();
    expect(screen.getByText(/150 personalizadas/)).toBeTruthy();
  });

  it('não inventa personalização quando o orçamento não trouxe', () => {
    render(<OrderItemsCard items={[item()]} />);

    expect(screen.queryByText(/Técnica:/)).toBeNull();
    expect(screen.queryByText(/Cor:/)).toBeNull();
    expect(screen.getByText('Garrafa esportiva')).toBeTruthy();
  });

  it('mostra o estado vazio', () => {
    render(<OrderItemsCard items={[]} />);
    expect(screen.getByText('Nenhum item neste pedido.')).toBeTruthy();
  });
});
