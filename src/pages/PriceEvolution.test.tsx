import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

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
        new_price: 12.5,
        price_change_percent: null,
        is_read: true,
        products: { name: 'Caneca' },
      },
      {
        id: 'a2',
        alert_type: 'price_increase',
        new_price: 20,
        price_change_percent: 8,
        is_read: true,
        products: { name: 'Squeeze' },
        suppliers: { name: 'Fornecedor X' },
      },
    ],
    unreadCount: 0,
    markAsRead: { mutate: vi.fn() },
    markAllAsRead: { mutate: vi.fn(), isPending: false },
  }),
}));

import PriceEvolution from './PriceEvolution';

describe('PriceEvolution — alertas', () => {
  it('identifica o alerta de concorrente, sem tratá-lo como alta de preço', () => {
    const { container } = render(
      <MemoryRouter>
        <HelmetProvider>
          <PriceEvolution />
        </HelmetProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Preço de concorrente')).toBeInTheDocument();
    expect(screen.getByText(/12,50/)).toBeInTheDocument();
    // A alta de preço continua com percentual, fornecedor e a única seta de alta.
    expect(screen.getByText('+8.0%')).toBeInTheDocument();
    expect(screen.getByText('Fornecedor X')).toBeInTheDocument();
    expect(container.querySelectorAll('.lucide-trending-up')).toHaveLength(1);
  });
});
