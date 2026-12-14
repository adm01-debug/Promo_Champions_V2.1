import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PerformanceBets } from './PerformanceBets';

const estado = { falharBets: false };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: () => Promise.resolve({ data: { user: null } }) },
    from: (tabela: string) => {
      const resultado = () => {
        if (tabela === 'performance_bets') {
          return estado.falharBets
            ? { data: null, error: { message: 'rls' } }
            : { data: [], error: null };
        }
        return { data: null, error: null };
      };
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.eq = () => chain;
      chain.order = () => resultado();
      chain.maybeSingle = () => Promise.resolve(resultado());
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
      <PerformanceBets />
    </QueryClientProvider>
  );
};

describe('PerformanceBets', () => {
  beforeEach(() => {
    estado.falharBets = false;
  });

  it('falha ao carregar apostas avisa, em vez de "Nenhuma aposta ainda"', async () => {
    estado.falharBets = true;
    renderizar();
    expect(
      await screen.findByText('Não foi possível carregar as apostas')
    ).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma aposta ainda')).not.toBeInTheDocument();
  });

  it('sem erro e sem apostas mostra o estado vazio real', async () => {
    renderizar();
    expect(await screen.findByText('Nenhuma aposta ainda')).toBeInTheDocument();
  });
});
