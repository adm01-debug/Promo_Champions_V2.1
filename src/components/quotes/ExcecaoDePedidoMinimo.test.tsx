import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Quote } from '@/hooks/useQuotes';

const regra = { modo: 'bloquear' };
vi.mock('@/hooks/comercial/useParametroOrcamento', () => ({
  useParametroOrcamento: () => ({
    data: {
      validade_dias: 7,
      pedido_minimo: 3500,
      pedido_minimo_modo: regra.modo,
      alteracao_aprovacao_horas: 4,
      alteracao_aprovacao_modo: 'avisar',
    },
  }),
}));
vi.mock('@/components/orders/PedirExcecaoComercial', () => ({
  PedirExcecaoComercial: (p: {
    tipo: string;
    pedidoId: string;
    numeroDoPedido: string;
  }) => <p>{`pedir:${p.tipo}:${p.pedidoId}:${p.numeroDoPedido}`}</p>,
}));

import { ExcecaoDePedidoMinimo } from './ExcecaoDePedidoMinimo';

const orcamento = (extra: Partial<Quote> = {}) =>
  ({
    id: 'q1',
    title: 'Canetas',
    quote_number: null,
    status: 'draft',
    total_value: 2000,
    ...extra,
  }) as Quote;

describe('ExcecaoDePedidoMinimo', () => {
  beforeEach(() => {
    regra.modo = 'bloquear';
  });

  it('rascunho abaixo do mínimo: explica e abre o pedido para este orçamento', () => {
    render(<ExcecaoDePedidoMinimo quote={orcamento()} />);
    expect(screen.getByRole('status')).toHaveTextContent(/exceção aprovada/i);
    expect(screen.getByText('pedir:pedido_minimo:q1:Canetas')).toBeInTheDocument();
  });

  it('no modo aviso não oferece exceção: nada está barrado', () => {
    regra.modo = 'avisar';
    render(<ExcecaoDePedidoMinimo quote={orcamento()} />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText(/^pedir:/)).not.toBeInTheDocument();
  });

  it('continua disponível até virar pedido: enviado, vencido e aprovado', () => {
    for (const status of ['sent', 'expired', 'approved']) {
      const { unmount } = render(<ExcecaoDePedidoMinimo quote={orcamento({ status })} />);
      expect(screen.getByText(/^pedir:/)).toBeInTheDocument();
      unmount();
    }
  });

  it('some no valor mínimo, na moeda que alcança o mínimo e quando já virou pedido', () => {
    for (const quote of [
      orcamento({ total_value: 3500 }),
      orcamento({ currency: 'USD', exchange_rate: 5.5 }),
      orcamento({ status: 'converted' }),
      orcamento({ status: 'approved', sale_id: 's1' }),
    ]) {
      const { container, unmount } = render(<ExcecaoDePedidoMinimo quote={quote} />);
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
  });
});
