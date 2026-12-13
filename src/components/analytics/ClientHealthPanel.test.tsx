import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

type Resultado = { data: unknown; error: unknown };

const estado = {
  portfolios: { data: [], error: null } as Resultado,
  clients: { data: [], error: null } as Resultado,
};

const TABELA_PARA_ESTADO: Record<string, keyof typeof estado> = {
  client_portfolio: 'portfolios',
  clients: 'clients',
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const chain: Record<string, unknown> = {};
      const chave = TABELA_PARA_ESTADO[tabela];
      const resultado = () =>
        Promise.resolve(
          chave
            ? estado[chave]
            : tabela === 'activities'
              ? { data: [], error: null }
              : { data: [], error: null }
        );
      chain.select = () => chain;
      chain.eq = () => chain;
      chain.order = () => chain;
      chain.limit = () => chain;
      chain.is = () => chain;
      chain.range = () => Promise.resolve({ data: [], error: null });
      chain.then = (resolve: (v: Resultado) => void) => resultado().then(resolve);
      return chain;
    },
  },
}));

const { ClientHealthPanel } = await import('./ClientHealthPanel');

function renderComQueryClient() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ClientHealthPanel />
    </QueryClientProvider>
  );
}

describe('ClientHealthPanel', () => {
  beforeEach(() => {
    estado.portfolios = { data: [], error: null };
    estado.clients = { data: [], error: null };
  });

  it('mostra mensagem de falha em vez de lista vazia quando a leitura de portfolio erra', async () => {
    estado.portfolios = { data: null, error: new Error('boom') };
    renderComQueryClient();
    expect(
      await screen.findByText('Falha ao carregar a saúde dos clientes')
    ).toBeTruthy();
  });

  it('mostra a lista real quando a consulta responde', async () => {
    estado.clients = {
      data: [{ id: 'c1', name: 'Cliente A', total_value: 60000 }],
      error: null,
    };
    renderComQueryClient();
    expect(await screen.findByText('Anomaly Priority List')).toBeTruthy();
    expect(screen.queryByText('Falha ao carregar a saúde dos clientes')).toBeNull();
  });
});
