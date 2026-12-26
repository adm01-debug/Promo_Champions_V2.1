import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PriceAlertsPanel } from './PriceAlertsPanel';

describe('PriceAlertsPanel', () => {
  it('mostra o alerta de concorrente sem percentual inventado', () => {
    render(
      <PriceAlertsPanel
        alerts={[
          {
            id: 'a1',
            alert_type: 'competitor_threat',
            // O banco grava o alerta de concorrente sem preço antigo nem variação.
            old_price: null,
            new_price: 12.34,
            price_change_percent: null,
            is_read: false,
            created_at: new Date().toISOString(),
            products: { name: 'Caneca' },
          },
        ]}
        unreadCount={1}
        onMarkAllRead={() => {}}
        formatCurrency={v => `R$ ${v.toFixed(2)}`}
      />
    );

    expect(screen.getByText('Concorrência')).toBeInTheDocument();
    expect(screen.getByText(/Preço do concorrente:/)).toHaveTextContent('R$ 12.34');
    expect(screen.queryByText(/%|→/)).not.toBeInTheDocument();
  });
});
