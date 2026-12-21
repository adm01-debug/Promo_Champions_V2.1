import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BIFilterBar } from './BIFilterBar';

// Radix Select depende de APIs de ponteiro que o jsdom não implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const base = {
  period: 'this_month' as const,
  onPeriodChange: vi.fn(),
  customRange: null,
  onCustomRangeChange: vi.fn(),
};

describe('BIFilterBar', () => {
  it('não renderiza o gatilho "Filtros" quando nenhum filtro opcional foi ligado', () => {
    render(<BIFilterBar {...base} onReset={vi.fn()} hasActiveFilters={false} />);

    expect(screen.queryByRole('button', { name: /Filtros/i })).toBeNull();
  });

  it('não renderiza o gatilho quando falta a lista ou o callback do filtro', () => {
    render(
      <BIFilterBar
        {...base}
        showSalespersonFilter
        salespeople={[{ id: 'v1', name: 'Ana' }]}
      />
    );

    expect(screen.queryByRole('button', { name: /Filtros/i })).toBeNull();
  });

  it('renderiza o gatilho e filtra por vendedor quando o filtro está ligado', async () => {
    const user = userEvent.setup();
    const onSalespersonChange = vi.fn();

    render(
      <BIFilterBar
        {...base}
        showSalespersonFilter
        salespeople={[
          { id: 'v1', name: 'Ana' },
          { id: 'v2', name: 'Bruno' },
        ]}
        onSalespersonChange={onSalespersonChange}
      />
    );

    await user.click(screen.getByRole('button', { name: /Filtros/i }));
    expect(screen.getByText('Filtros Avançados')).toBeInTheDocument();
    expect(screen.getByText('Vendedor')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'Bruno' }));

    expect(onSalespersonChange).toHaveBeenCalledWith('v2');
  });

  it('não conta no badge filtro cujo valor chegou sem o controle correspondente', () => {
    render(
      <BIFilterBar
        {...base}
        showSalespersonFilter
        salespeople={[{ id: 'v1', name: 'Ana' }]}
        onSalespersonChange={vi.fn()}
        salespersonId="v1"
        category="Brindes"
        source="Inbound"
      />
    );

    expect(screen.getByRole('button', { name: /Filtros/i })).toHaveTextContent('1');
  });
});
