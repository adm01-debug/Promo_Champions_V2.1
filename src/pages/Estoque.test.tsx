import { render } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const refetchInv = vi.fn();
const refetchMov = vi.fn();
const refetchForecast = vi.fn();
const estado = { isError: true };

vi.mock('@/hooks/useInventory', () => ({
  useInventoryLevels: () => ({
    data: [],
    isLoading: false,
    isError: estado.isError,
    refetch: refetchInv,
  }),
  useStockMovements: () => ({
    data: [],
    isLoading: false,
    isError: estado.isError,
    refetch: refetchMov,
  }),
  useAddStockMovement: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock('@/hooks/useStockForecast', () => ({
  useStockForecast: () => ({
    data: [],
    isLoading: false,
    isError: estado.isError,
    refetch: refetchForecast,
  }),
}));

const { default: Estoque } = await import('./Estoque');

function renderizar() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <Estoque />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('Estoque', () => {
  it('mostra erro do estoque com nova tentativa, nao o estado vazio, quando a leitura falha', () => {
    estado.isError = true;
    renderizar();

    expect(screen.getByText('Não foi possível carregar o estoque')).toBeTruthy();
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeTruthy();
    expect(screen.queryByText(/Aguardando suprimentos da elite/i)).toBeNull();
  });

  it('mantem o estado vazio quando a leitura deu certo e veio sem produto', () => {
    estado.isError = false;
    renderizar();

    expect(screen.getByText(/Aguardando suprimentos da elite/i)).toBeTruthy();
    expect(screen.queryByText('Não foi possível carregar o estoque')).toBeNull();
  });
});
