import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const estado = { falhar: false };
/** Filtros aplicados por tabela, para provar o `deleted_at is null`. */
const filtros: Record<string, string[]> = {};

const vendaGanha = {
  id: 'v1',
  amount: 1000,
  status: 'completed',
  created_at: '2026-12-01T10:00:00Z',
  salesperson_id: 'sp1',
  client_name: 'Cliente A',
  product_name: 'Caneta',
};

vi.mock('@/integrations/supabase/client', () => {
  const resultado = () =>
    estado.falhar
      ? { data: null, error: new Error('rls') }
      : { data: [vendaGanha], error: null };

  const builder = (tabela: string) => {
    const chain: Record<string, unknown> = {};
    ['select', 'gte', 'lte'].forEach(m => {
      chain[m] = () => chain;
    });
    chain.is = (coluna: string, valor: unknown) => {
      filtros[tabela] = [...(filtros[tabela] ?? []), `${coluna}=${String(valor)}`];
      return chain;
    };
    chain.then = (resolve: (v: unknown) => unknown) =>
      Promise.resolve(resultado()).then(resolve);
    return chain;
  };

  return {
    supabase: {
      from: (tabela: string) => builder(tabela),
      rpc: () =>
        Promise.resolve(
          estado.falhar
            ? { data: null, error: new Error('rls') }
            : { data: [], error: null }
        ),
    },
  };
});

vi.mock('@/components/reports/ExecInsightsBanner', () => ({
  ExecInsightsBanner: () => null,
}));
vi.mock('@/components/reports/QBRStoryGenerator', () => ({
  QBRStoryGenerator: () => null,
}));

async function renderPage() {
  const { default: RelatoriosExecutivos } = await import('./RelatoriosExecutivos');
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HelmetProvider>
        <MemoryRouter>
          <RelatoriosExecutivos />
        </MemoryRouter>
      </HelmetProvider>
    </QueryClientProvider>
  );
}

describe('RelatoriosExecutivos', () => {
  beforeEach(() => {
    estado.falhar = false;
    Object.keys(filtros).forEach(k => delete filtros[k]);
  });

  it('falha de leitura mostra aviso em vez de relatorio em branco', async () => {
    estado.falhar = true;
    await renderPage();

    expect(
      await screen.findByText(/Não foi possível carregar o relatório/i)
    ).toBeTruthy();
    expect(screen.queryByText('Faturamento')).toBeNull();
  });

  it('leitura com sucesso mostra os kpis do periodo', async () => {
    await renderPage();

    expect(await screen.findByText('Faturamento')).toBeTruthy();
    expect(screen.queryByText(/Não foi possível carregar o relatório/i)).toBeNull();
  });

  it('nao conta venda excluida: a consulta de sales filtra deleted_at', async () => {
    await renderPage();
    await screen.findByText('Faturamento');

    expect(filtros.sales).toContain('deleted_at=null');
  });
});
