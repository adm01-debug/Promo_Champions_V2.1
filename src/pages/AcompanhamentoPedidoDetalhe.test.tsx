import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  rastreio: {
    data: undefined as unknown,
    isLoading: false,
    isError: false,
  },
}));

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('@/hooks/orders/useOrder', () => ({
  useOrder: () => ({
    data: {
      order: {
        id: 'order-1',
        order_number: 'ORC-20260826-00000001',
        status: 'confirmed',
        subtotal: 1000,
        shipping: 50,
        total: 1050,
        cancellation_reason: null,
        notes: null,
        created_at: '2026-08-20T12:00:00.000Z',
        updated_at: '2026-08-22T14:30:00.000Z',
      },
      items: [],
      events: [],
    },
    isLoading: false,
    isError: false,
  }),
}));
vi.mock('@/hooks/orders/useOrderNps', () => ({
  useOrderNps: () => ({ data: null }),
}));
vi.mock('@/hooks/orders/useOrderTracking', () => ({
  useOrderTrackingDetail: () => estado.rastreio,
}));
vi.mock('@/components/orders/AlteracaoPedidoCard', () => ({
  AlteracaoPedidoCard: () => null,
}));
vi.mock('@/components/orders/CancelamentoPedidoCard', () => ({
  CancelamentoPedidoCard: () => null,
}));
vi.mock('@/components/orders/OrderStatusTimeline', () => ({
  OrderStatusTimeline: () => null,
}));
vi.mock('@/components/orders/OrderTrackingBoard', () => ({
  OrderTrackingBoard: () => null,
}));
vi.mock('@/components/orders/OrderItemsCard', () => ({ OrderItemsCard: () => null }));
vi.mock('@/components/orders/OrderSummaryCard', () => ({ OrderSummaryCard: () => null }));
vi.mock('@/components/orders/EnvioParcialCard', () => ({ EnvioParcialCard: () => null }));
vi.mock('@/components/orders/AmostraOrcamentoCard', () => ({
  AmostraOrcamentoCard: () => null,
}));
vi.mock('@/components/orders/EtapasDoPedidoCard', () => ({
  EtapasDoPedidoCard: () => null,
}));
vi.mock('@/components/orders/DadosDosSetoresCard', () => ({
  DadosDosSetoresCard: () => null,
}));
vi.mock('@/components/orders/PedirExcecaoComercial', () => ({
  PedirExcecaoComercial: () => null,
}));
vi.mock('@/components/navigation/BackButton', () => ({ BackButton: () => null }));

import AcompanhamentoPedidoDetalhe from './AcompanhamentoPedidoDetalhe';

const renderizar = () =>
  render(
    <MemoryRouter initialEntries={['/acompanhamento-pedidos/order-1']}>
      <Routes>
        <Route
          path="/acompanhamento-pedidos/:id"
          element={<AcompanhamentoPedidoDetalhe />}
        />
      </Routes>
    </MemoryRouter>
  );

describe('AcompanhamentoPedidoDetalhe — cliente do pedido', () => {
  beforeEach(() => {
    estado.rastreio = { data: undefined, isLoading: false, isError: false };
  });

  it('mostra o nome do cliente que o card de acompanhamento já exibia', () => {
    estado.rastreio = {
      data: { id: 'order-1', clientName: 'Cliente real' },
      isLoading: false,
      isError: false,
    };

    renderizar();

    expect(screen.getByText('Cliente real')).toBeInTheDocument();
  });

  it('distingue falha de leitura de cliente ausente', () => {
    estado.rastreio = { data: undefined, isLoading: false, isError: true };

    renderizar();

    expect(screen.getByText('Cliente não carregado')).toBeInTheDocument();
  });

  it('diz "não informado" quando o pedido não tem cliente vinculado', () => {
    estado.rastreio = {
      data: { id: 'order-1', clientName: null },
      isLoading: false,
      isError: false,
    };

    renderizar();

    expect(screen.getByText('Cliente não informado')).toBeInTheDocument();
  });
});
