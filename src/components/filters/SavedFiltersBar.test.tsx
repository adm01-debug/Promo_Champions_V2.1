import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SavedFiltersBar } from './SavedFiltersBar';

const updateMutate = vi.fn();
const onApplyFilter = vi.fn();

vi.mock('@/hooks/useSavedFilters', () => ({
  useSavedFilters: () => ({
    filters: [
      {
        id: 'f1',
        name: 'Clientes VIP',
        is_default: false,
        filters: { tier: 'vip' },
      },
    ],
    saveFilter: { mutate: vi.fn(), isPending: false },
    updateFilter: { mutate: updateMutate, isPending: false },
    deleteFilter: { mutate: vi.fn(), isPending: false },
  }),
}));

describe('SavedFiltersBar — renomear', () => {
  beforeEach(() => {
    updateMutate.mockReset();
    onApplyFilter.mockReset();
  });

  it('renomeia o filtro pelo botão do lápis sem aplicar o filtro', () => {
    render(
      <SavedFiltersBar
        entityType="clientes"
        currentFilters={{}}
        onApplyFilter={onApplyFilter}
      />
    );

    fireEvent.click(screen.getByLabelText('Renomear filtro Clientes VIP'));
    const input = screen.getByLabelText('Novo nome do filtro');
    expect(input).toHaveValue('Clientes VIP');
    expect(screen.getByRole('button', { name: 'Renomear' })).toBeDisabled();

    fireEvent.change(input, { target: { value: '  Clientes Premium ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Renomear' }));

    expect(updateMutate).toHaveBeenCalledTimes(1);
    expect(updateMutate.mock.calls[0]?.[0]).toEqual({
      id: 'f1',
      name: 'Clientes Premium',
    });
    expect(onApplyFilter).not.toHaveBeenCalled();
  });

  it('clicar no nome continua aplicando o filtro', () => {
    render(
      <SavedFiltersBar
        entityType="clientes"
        currentFilters={{}}
        onApplyFilter={onApplyFilter}
      />
    );
    fireEvent.click(screen.getByText('Clientes VIP'));
    expect(onApplyFilter).toHaveBeenCalledWith({ tier: 'vip' });
  });
});
