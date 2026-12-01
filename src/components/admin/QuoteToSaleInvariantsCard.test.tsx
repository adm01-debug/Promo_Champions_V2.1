import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { QuoteToSaleInvariants } from '@/hooks/admin/useQuoteToSaleInvariants';

const useQuoteToSaleInvariants = vi.fn();
vi.mock('@/hooks/admin/useQuoteToSaleInvariants', async () => {
  const real = await vi.importActual<
    typeof import('@/hooks/admin/useQuoteToSaleInvariants')
  >('@/hooks/admin/useQuoteToSaleInvariants');
  return {
    ...real,
    useQuoteToSaleInvariants: () => useQuoteToSaleInvariants(),
  };
});

import { QuoteToSaleInvariantsCard } from './QuoteToSaleInvariantsCard';

const ok: QuoteToSaleInvariants = {
  duplicate_order_numbers: 0,
  orphan_sales: 0,
  quotes_with_multiple_orders: 0,
  orders_conversion_seq_last: 980,
  max_orc_suffix: 980,
  sequence_gap: 0,
  all_ok: true,
  checked_at: '2026-12-01T22:30:00.000Z',
};

describe('QuoteToSaleInvariantsCard', () => {
  beforeEach(() => useQuoteToSaleInvariants.mockReset());

  it('mostra carregando', () => {
    useQuoteToSaleInvariants.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    });
    const { container } = render(<QuoteToSaleInvariantsCard />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('mostra erro sem derrubar o painel', () => {
    useQuoteToSaleInvariants.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });
    render(<QuoteToSaleInvariantsCard />);
    expect(screen.getByRole('alert')).toHaveTextContent(/não foi possível ler/i);
  });

  it('tudo ok mostra o selo e a sequence', () => {
    useQuoteToSaleInvariants.mockReturnValue({
      data: ok,
      isLoading: false,
      isError: false,
    });
    render(<QuoteToSaleInvariantsCard />);
    expect(screen.getByText('TUDO OK')).toBeInTheDocument();
    expect(screen.getByText(/sequence 980/)).toBeInTheDocument();
  });

  it('com divergencia lista o problema e conta no selo', () => {
    useQuoteToSaleInvariants.mockReturnValue({
      data: { ...ok, all_ok: false, orphan_sales: 4, sequence_gap: 2 },
      isLoading: false,
      isError: false,
    });
    render(<QuoteToSaleInvariantsCard />);
    expect(screen.getByText('2 PROBLEMA(S)')).toBeInTheDocument();
    expect(screen.getByText(/Vendas órfãs de cotação/i)).toBeInTheDocument();
    expect(screen.getByText(/Sequence de conversão atrasada/i)).toBeInTheDocument();
  });

  it('sem linha para o perfil, explica em vez de mostrar zeros', () => {
    useQuoteToSaleInvariants.mockReturnValue({
      data: null,
      isLoading: false,
      isError: false,
    });
    render(<QuoteToSaleInvariantsCard />);
    expect(screen.getByText(/Sem leitura disponível/i)).toBeInTheDocument();
  });
});
