import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TerritoryWars } from './TerritoryWars';

const estado = { falharSales: false };
/** Guarda o filtro de status que a tela manda ao PostgREST. */
const filtros: Record<string, unknown[]> = {};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: () => Promise.resolve({ data: [], error: null }),
    from: (tabela: string) => {
      const resultado = () => {
        if (tabela === 'sales') {
          return estado.falharSales
            ? { data: null, error: { message: 'rls' } }
            : { data: [], error: null };
        }
        return { data: null, error: null };
      };
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.eq = () => resultado();
      chain.in = (coluna: string, valores: unknown[]) => {
        filtros[`${tabela}.${coluna}`] = valores;
        return resultado();
      };
      chain.then = (fn: (v: unknown) => unknown) => Promise.resolve(resultado()).then(fn);
      return chain;
    },
  },
}));

const renderizar = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <TerritoryWars />
    </QueryClientProvider>
  );
};

describe('TerritoryWars', () => {
  beforeEach(() => {
    estado.falharSales = false;
    for (const k of Object.keys(filtros)) delete filtros[k];
  });

  it('conta como território as três grafias de venda ganha', async () => {
    renderizar();
    await screen.findByText('Nenhum território ainda');
    // 'completed' = entrada manual, 'closed' = sync Bitrix24. Filtrar só 'won'
    // subcontava o território de cada vendedor.
    expect(filtros['sales.status']).toEqual(['completed', 'won', 'closed']);
  });

  it('falha ao carregar vendas avisa, em vez de "Nenhum território ainda"', async () => {
    estado.falharSales = true;
    renderizar();
    expect(
      await screen.findByText('Não foi possível carregar os territórios')
    ).toBeInTheDocument();
    expect(screen.queryByText('Nenhum território ainda')).not.toBeInTheDocument();
  });

  it('sem erro e sem vendas mostra o estado vazio real', async () => {
    renderizar();
    expect(await screen.findByText('Nenhum território ainda')).toBeInTheDocument();
  });
});
