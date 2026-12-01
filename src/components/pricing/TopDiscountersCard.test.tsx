import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { TopDiscounter } from '@/hooks/usePricingIntelligence';

import { TopDiscountersCard } from './TopDiscountersCard';

function disc(n: number): TopDiscounter {
  return {
    salesperson_id: `sp-${n}`,
    salesperson_name: `Vendedor ${n}`,
    deals_count: n,
    total_revenue: 10000 * n,
    avg_ticket: 5000,
    avg_discount_pct: 0.3,
    revenue_lost: 1000 * n,
  };
}

describe('TopDiscountersCard — ver ranking completo de erosao', () => {
  it('abre o ranking inteiro e volta para o top 5', async () => {
    render(
      <TopDiscountersCard
        discounters={Array.from({ length: 9 }, (_, i) => disc(i + 1))}
      />
    );

    expect(screen.queryByText('Vendedor 6')).not.toBeInTheDocument();

    const botao = screen.getByRole('button', {
      name: /ver ranking completo de erosão \(9\)/i,
    });
    expect(botao).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(botao);
    expect(screen.getByText('Vendedor 9')).toBeInTheDocument();

    const recolher = screen.getByRole('button', { name: /mostrar apenas o top 5/i });
    expect(recolher).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(recolher);
    expect(screen.queryByText('Vendedor 6')).not.toBeInTheDocument();
  });

  it('nao mostra o botao quando a lista cabe no top 5', () => {
    render(<TopDiscountersCard discounters={[disc(1), disc(2)]} />);
    expect(screen.queryByRole('button', { name: /ranking completo/i })).toBeNull();
  });
});
