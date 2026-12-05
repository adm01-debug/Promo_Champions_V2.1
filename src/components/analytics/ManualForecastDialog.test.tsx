import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ManualForecastDialog } from './ManualForecastDialog';

const inventory = [
  { product_id: 'p-1', products: { name: 'Caneca Personalizada' } },
  { product_id: 'p-2', products: { name: 'Camiseta Dry Fit' } },
];

describe('ManualForecastDialog', () => {
  it('bloqueia o envio sem produto selecionado', () => {
    const onSubmit = vi.fn();
    render(
      <ManualForecastDialog
        inventoryLevels={inventory}
        onSubmit={onSubmit}
        isSaving={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /projeção manual/i }));
    fireEvent.change(screen.getByLabelText(/quantidade/i), {
      target: { value: '150' },
    });
    fireEvent.click(screen.getByRole('button', { name: /salvar projeção/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/selecione um produto/i)).toBeInTheDocument();
  });

  it('rejeita quantidade negativa', () => {
    const onSubmit = vi.fn();
    render(
      <ManualForecastDialog
        inventoryLevels={inventory}
        onSubmit={onSubmit}
        isSaving={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /projeção manual/i }));
    fireEvent.change(screen.getByLabelText(/quantidade/i), {
      target: { value: '-5' },
    });
    fireEvent.click(screen.getByRole('button', { name: /salvar projeção/i }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('informa quando não há produto com estoque', () => {    render(
      <ManualForecastDialog
        inventoryLevels={[]}
        onSubmit={vi.fn()}
        isSaving={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /projeção manual/i }));

    expect(
      screen.getByText(/nenhum produto com estoque cadastrado/i)
    ).toBeInTheDocument();
  });
});