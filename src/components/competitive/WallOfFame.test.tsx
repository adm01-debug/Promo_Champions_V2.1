import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WallOfFame } from './WallOfFame';

const estado = { falharKudos: false };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    channel: () => ({ on: () => ({ subscribe: () => ({}) }) }),
    removeChannel: () => {},
    rpc: () => Promise.resolve({ data: [], error: null }),
    from: (tabela: string) => {
      const resultado = () => {
        if (tabela === 'kudos') {
          return estado.falharKudos
            ? { data: null, error: { message: 'rls' } }
            : { data: [], error: null };
        }
        return { data: null, error: null };
      };
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.order = () => chain;
      chain.limit = () => resultado();
      chain.then = (fn: (v: unknown) => unknown) => Promise.resolve(resultado()).then(fn);
      return chain;
    },
  },
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const renderizar = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <WallOfFame />
    </QueryClientProvider>
  );
};

describe('WallOfFame', () => {
  beforeEach(() => {
    estado.falharKudos = false;
  });

  it('falha ao carregar kudos avisa, em vez de "Nenhum kudos ainda"', async () => {
    estado.falharKudos = true;
    renderizar();
    expect(
      await screen.findByText('Não foi possível carregar o Wall of Fame')
    ).toBeInTheDocument();
    expect(screen.queryByText('Nenhum kudos ainda')).not.toBeInTheDocument();
  });

  it('sem erro e sem kudos mostra o estado vazio real', async () => {
    renderizar();
    expect(await screen.findByText('Nenhum kudos ainda')).toBeInTheDocument();
  });
});
