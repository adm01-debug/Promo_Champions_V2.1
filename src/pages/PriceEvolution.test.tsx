import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import PriceEvolution from './PriceEvolution';

vi.mock('@/hooks/useProducts', () => ({
  useProducts: () => ({ data: [], isLoading: false }),
}));

vi.mock('@/hooks/usePriceHistory', () => ({
  usePriceHistory: () => ({ data: [], isLoading: false }),
  usePriceAlerts: () => ({
    alerts: [
      {
        id: 'a1',
        alert_type: 'competitor_threat',
        // O banco grava o alerta de concorrente sem fornecedor nem variação.
        old_price: null,
        new_price: 12.34,
        price_change_percent: null,
        is_read: false,
        created_at: new Date().toISOString(),
        products: { name: 'Caneca' },
      },
    ],
    unreadCount: 1,
    markAsRead: { mutate: vi.fn() },
    markAllAsRead: { mutate: vi.fn(), isPending: false },
  }),
}));

describe('PriceEvolution', () => {
  it('identifica o alerta de concorrente e mostra o preço dele', () => {
    render(
      <HelmetProvider>
        <MemoryRouter>
          <PriceEvolution />
        </MemoryRouter>
      </HelmetProvider>
    );

    expect(screen.getByText('Concorrente')).toBeInTheDocument();
    expect(screen.getByText(/R\$\s12,34/)).toBeInTheDocument();
  });
});
