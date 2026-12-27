import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estadoDoBi: { isError: boolean; data: unknown } = {
  isError: true,
  data: undefined,
};

vi.mock('@/hooks/bi/useBIVendedor', () => ({
  useBIVendedor: () => ({
    data: estadoDoBi.data,
    isLoading: false,
    isError: estadoDoBi.isError,
    refetch: vi.fn(),
  }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    salesperson: {
      id: 'sp-1',
      name: 'Ana Souza',
      avatar_url: null,
      commission_rate: 5,
    },
  }),
}));

vi.mock('@/components/bi/BIVendedorCharts', () => ({ BIVendedorCharts: () => null }));
vi.mock('@/components/vendedor/RunRateProjectionCard', () => ({
  RunRateProjectionCard: ({ commissionRate }: { commissionRate: number }) => (
    <p>{`comissao:${commissionRate}`}</p>
  ),
}));

const { default: BIVendedor } = await import('./BIVendedor');

function renderPagina() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HelmetProvider>
        <MemoryRouter>
          <BIVendedor />
        </MemoryRouter>
      </HelmetProvider>
    </QueryClientProvider>
  );
}

describe('BIVendedor', () => {
  beforeEach(() => {
    estadoDoBi.isError = true;
    estadoDoBi.data = undefined;
  });

  it('projeção usa o percentual do vendedor, não um número fixo', () => {
    estadoDoBi.isError = false;
    estadoDoBi.data = { commissionRate: 6.5, dealsByStage: [], activitiesByType: [] };
    renderPagina();
    expect(screen.getByText('comissao:6.5')).toBeInTheDocument();
  });

  it('falha de leitura nao vira painel zerado', () => {
    renderPagina();
    expect(screen.getByText('Não foi possível carregar o seu BI')).toBeInTheDocument();
    expect(
      screen.getByText(
        'A leitura falhou agora. Os números não são zero — não foram lidos.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('sem falha nao mostra o bloco de erro', () => {
    estadoDoBi.isError = false;
    renderPagina();
    expect(
      screen.queryByText('Não foi possível carregar o seu BI')
    ).not.toBeInTheDocument();
  });
});
