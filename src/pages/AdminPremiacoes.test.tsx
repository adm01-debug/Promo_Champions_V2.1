import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';

const estado: { isError: boolean; data: unknown[] } = { isError: false, data: [] };

vi.mock('@/hooks/useCommissionBonuses', () => ({
  useCommissionBonuses: () => ({
    data: estado.data,
    isLoading: false,
    isError: estado.isError,
    refetch: vi.fn(),
  }),
  useUpsertCommissionBonus: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteCommissionBonus: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock('@/hooks/sales/useSalespeopleList', () => ({
  useSalespeopleList: () => ({ data: [], isLoading: false }),
}));

async function renderPage() {
  const { default: AdminPremiacoes } = await import('./AdminPremiacoes');
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <AdminPremiacoes />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('AdminPremiacoes', () => {
  beforeEach(() => {
    estado.isError = false;
    estado.data = [];
  });

  it('falha de leitura nao vira "Nenhuma premiacao cadastrada"', async () => {
    estado.isError = true;
    await renderPage();

    expect(screen.getByText(/Não foi possível carregar as premiações/i)).toBeTruthy();
    expect(screen.queryByText(/Nenhuma premiação cadastrada/i)).toBeNull();
  });

  it('lista realmente vazia continua mostrando o estado vazio', async () => {
    await renderPage();

    expect(screen.getByText(/Nenhuma premiação cadastrada/i)).toBeTruthy();
    expect(screen.queryByText(/Não foi possível carregar as premiações/i)).toBeNull();
  });
});
