import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
const inseridos: Record<string, unknown> = {};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => ({
      insert: (linha: Record<string, unknown>) => {
        inseridos[tabela] = linha;
        return Object.assign(Promise.resolve({ error: null }), {
          select: () => ({
            single: async () => ({ data: { id: 'task-1' }, error: null }),
          }),
        });
      },
    }),
  },
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    salesperson: { id: 'sp-1', name: 'Vendedor' },
    user: { id: 'login-1' },
  }),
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

  it('o log grava o id de login e a tarefa grava o id de vendedor', async () => {
    estadoDosLeads.isError = false;
    estadoDosLeads.data = [
      {
        id: 'sale-1',
        client_name: 'Cliente',
        product_name: 'Caneca',
        amount: 100,
        status: 'pending',
        updated_at: '2026-01-01T00:00:00Z',
        days_inactive: 10,
        temperature: 'cold',
        suggested_action: 'Ligar',
        suggested_channel: 'call',
      },
    ];
    await renderizar();

    fireEvent.click(await screen.findByRole('button', { name: /Criar Tarefa/ }));

    await waitFor(() => expect(inseridos.follow_up_audit_logs).toBeTruthy());
    expect(inseridos.follow_up_audit_logs).toMatchObject({ user_id: 'login-1' });
    expect(inseridos.tasks).toMatchObject({ salesperson_id: 'sp-1' });
  });
});
