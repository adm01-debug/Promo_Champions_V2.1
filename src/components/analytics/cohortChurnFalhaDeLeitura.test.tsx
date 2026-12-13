import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * O que estes testes protegem
 *
 * As duas abas de /analytics abaixo tratavam falha de leitura como ausência de
 * dado: o cohort mostrava "Dados insuficientes para análise de cohort" e o
 * painel de churn mostrava "nenhum cliente em risco de churn". Nos dois casos
 * o dono leria carteira saudável onde a leitura simplesmente não aconteceu.
 */

const estado = { falhar: false };
/** Filtros aplicados por tabela, para provar o `deleted_at is null`. */
const filtros: Record<string, string[]> = {};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const resultado = () =>
        estado.falhar
          ? { data: null, error: { message: 'rls' } }
          : { data: [], error: null };
      const chain: Record<string, unknown> = {};
      chain.select = () => chain;
      chain.in = () => chain;
      chain.limit = () => chain;
      chain.order = () => chain;
      chain.gte = () => chain;
      chain.is = (coluna: string, valor: unknown) => {
        filtros[tabela] = [...(filtros[tabela] ?? []), `${coluna}=${String(valor)}`];
        return chain;
      };
      chain.then = (fn: (v: unknown) => unknown) => Promise.resolve(resultado()).then(fn);
      return chain;
    },
  },
}));

const renderizar = (node: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
};

describe('CohortAnalysis', () => {
  beforeEach(() => {
    estado.falhar = false;
    Object.keys(filtros).forEach(k => delete filtros[k]);
  });

  it('ignora venda apagada ao medir retenção', async () => {
    const { CohortAnalysis } = await import('./CohortAnalysis');
    renderizar(<CohortAnalysis />);
    await waitFor(() => expect(filtros.sales).toContain('deleted_at=null'));
  });

  it('falha de leitura avisa em vez de "Dados insuficientes"', async () => {
    estado.falhar = true;
    const { CohortAnalysis } = await import('./CohortAnalysis');
    renderizar(<CohortAnalysis />);
    expect(
      await screen.findByText(/Não foi possível carregar o cohort/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Dados insuficientes/i)).not.toBeInTheDocument();
  });
});

describe('ChurnPredictionPanelConectado', () => {
  beforeEach(() => {
    estado.falhar = false;
  });

  it('falha de leitura avisa em vez de "nenhum cliente em risco"', async () => {
    estado.falhar = true;
    const { ChurnPredictionPanelConectado } =
      await import('./ChurnPredictionPanelConectado');
    renderizar(<ChurnPredictionPanelConectado />);
    expect(
      await screen.findByText(/Não foi possível carregar o risco de churn/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/nenhum cliente em risco de churn/i)
    ).not.toBeInTheDocument();
  });

  it('sucesso sem cliente em risco mostra o estado vazio de verdade', async () => {
    const { ChurnPredictionPanelConectado } =
      await import('./ChurnPredictionPanelConectado');
    renderizar(<ChurnPredictionPanelConectado />);
    expect(
      await screen.findByText(/nenhum cliente em risco de churn/i)
    ).toBeInTheDocument();
  });
});
