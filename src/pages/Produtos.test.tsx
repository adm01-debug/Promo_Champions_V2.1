import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Product } from '@/hooks/useProducts';

const estadoDoCatalogo: { isError: boolean; data: Product[] } = {
  isError: true,
  data: [],
};

const mutacaoVazia = () => ({
  mutate: vi.fn(),
  mutateAsync: vi.fn(),
  isPending: false,
});

vi.mock('@/hooks/useProducts', () => ({
  useProducts: () => ({
    data: estadoDoCatalogo.data,
    isLoading: false,
    isError: estadoDoCatalogo.isError,
    refetch: vi.fn(),
  }),
  useDeleteProduct: mutacaoVazia,
  useCreateProduct: mutacaoVazia,
  useUpdateProduct: mutacaoVazia,
}));

const renderizar = async () => {
  const { default: Produtos } = await import('./Produtos');
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <Produtos />
      </MemoryRouter>
    </HelmetProvider>
  );
};

describe('Produtos', () => {
  beforeEach(() => {
    estadoDoCatalogo.isError = true;
    estadoDoCatalogo.data = [];
  });

  it('falha de leitura nao aparece como catalogo vazio', async () => {
    await renderizar();

    expect(screen.getByText('Não foi possível carregar o catálogo')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy();
    // O convite a cadastrar produto nao pode aparecer: o vendedor duplicaria
    // o catalogo inteiro por causa de um erro de consulta.
    expect(screen.queryByText(/Nenhum produto cadastrado/i)).toBeNull();
  });

  it('catalogo realmente vazio continua convidando a cadastrar', async () => {
    estadoDoCatalogo.isError = false;
    await renderizar();

    expect(screen.queryByText('Não foi possível carregar o catálogo')).toBeNull();
    expect(screen.getByText(/Nenhum produto cadastrado/i)).toBeTruthy();
  });
});
