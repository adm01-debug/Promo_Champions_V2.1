import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TournamentBrackets } from './TournamentBrackets';

const estado = { falharTournaments: false };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: () => Promise.resolve({ data: { user: null } }) },
    rpc: () => Promise.resolve({ data: [], error: null }),
    from: (tabela: string) => {
      const resultado = () => {
        if (tabela === 'tournaments') {
          return estado.falharTournaments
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
      <TournamentBrackets />
    </QueryClientProvider>
  );
};

describe('TournamentBrackets', () => {
  beforeEach(() => {
    estado.falharTournaments = false;
  });

  it('falha ao carregar torneios avisa, em vez de "Nenhum torneio ainda"', async () => {
    estado.falharTournaments = true;
    renderizar();
    expect(
      await screen.findByText('Não foi possível carregar os torneios')
    ).toBeInTheDocument();
    expect(screen.queryByText('Nenhum torneio ainda')).not.toBeInTheDocument();
  });

  it('sem erro e sem torneios mostra o estado vazio real', async () => {
    renderizar();
    expect(await screen.findByText('Nenhum torneio ainda')).toBeInTheDocument();
  });
});
