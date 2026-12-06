import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LTVBySegment } from './LTVBySegment';

/** Filtros aplicados por tabela, para provar o `deleted_at is null`. */
const filtros: Record<string, string[]> = {};
const estado = { falharSales: false, falharClients: false };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const resultado = () => {
        if (tabela === 'sales') {
          return estado.falharSales
            ? { data: null, error: { message: 'rls' } }
            : {
                data: [
                  {
                    client_id: 'c1',
                    client_name: 'Cliente Um',
                    amount: 1000,
                    status: 'won',
                    product_name: 'Caneta',
                    created_at: '2026-01-01T00:00:00Z',
                  },
                ],
                error: null,
              };
        }
        return estado.falharClients
          ? { data: null, error: { message: 'rls' } }
          : {
              data: [
                {
                  id: 'c1',
                  name: 'Cliente Um',
                  company: 'Empresa Um',
                  total_value: 1000,
                  created_at: '2026-01-01T00:00:00Z',
                },
              ],
              error: null,
            };
      };
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.in = () => resultado();
      chain.is = (coluna: string, valor: unknown) => {
        filtros[tabela] = [...(filtros[tabela] ?? []), `${coluna}=${String(valor)}`];
        return chain;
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
      <LTVBySegment />
    </QueryClientProvider>
  );
};

describe('LTVBySegment', () => {
  beforeEach(() => {
    estado.falharSales = false;
    estado.falharClients = false;
    Object.keys(filtros).forEach(k => delete filtros[k]);
  });

  it('ignora venda apagada ao somar o LTV', async () => {
    renderizar();
    await waitFor(() => expect(filtros.sales).toContain('deleted_at=null'));
  });

  it('falha em sales avisa em vez de "Dados insuficientes"', async () => {
    estado.falharSales = true;
    renderizar();
    expect(
      await screen.findByText(/Não foi possível carregar o LTV/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Dados insuficientes/i)).not.toBeInTheDocument();
  });

  it('falha em clients também avisa, em vez de segmentar errado em silêncio', async () => {
    estado.falharClients = true;
    renderizar();
    expect(
      await screen.findByText(/Não foi possível carregar o LTV/i)
    ).toBeInTheDocument();
  });
});
