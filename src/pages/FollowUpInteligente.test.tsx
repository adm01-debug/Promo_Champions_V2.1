import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estadoDosLeads: { isError: boolean; data: unknown[] } = {
  isError: true,
  data: [],
};

vi.mock('@/hooks/follow-up/useFollowUpData', () => ({
  useFollowUpLeads: () => ({
    data: estadoDosLeads.data,
    isLoading: false,
    isError: estadoDosLeads.isError,
    refetch: vi.fn(),
  }),
  useFollowUpSettings: () => ({ data: null }),
  useFollowUpAuditLogs: () => ({ data: [] }),
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: { id: 'sp-1', name: 'Vendedor' } }),
}));
vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ isAdmin: false }),
}));

const renderizar = async () => {
  const { default: FollowUpInteligente } = await import('./FollowUpInteligente');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HelmetProvider>
        <MemoryRouter>
          <FollowUpInteligente />
        </MemoryRouter>
      </HelmetProvider>
    </QueryClientProvider>
  );
};

describe('FollowUpInteligente', () => {
  beforeEach(() => {
    estadoDosLeads.isError = true;
    estadoDosLeads.data = [];
  });

  it('falha de leitura nao aparece como "Tudo em dia"', async () => {
    await renderizar();

    expect(screen.getByText('Não foi possível carregar os leads esfriando')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy();
    // O selo verde de "tudo em dia" tranquilizava o vendedor justamente quando
    // a consulta falhou: lead continuaria esfriando sem follow-up.
    expect(screen.queryByText(/Tudo em dia/)).toBeNull();
  });

  it('sem lead esfriando continua mostrando "Tudo em dia"', async () => {
    estadoDosLeads.isError = false;
    await renderizar();

    expect(screen.getByText(/Tudo em dia/)).toBeTruthy();
    expect(screen.queryByText('Não foi possível carregar os leads esfriando')).toBeNull();
  });
});
