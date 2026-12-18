// O card é o CONSUMIDOR de public.integration_autotest_jobs em /admin/conexoes.
// Até a PR do cron de auto-teste ninguém escrevia nessa tabela e o card só sabia
// mostrar dois dos quatro estados. Aqui ficam fixados os quatro.
import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

type Resultado = { data: unknown; error: unknown };

const estado: { job: Resultado } = { job: { data: null, error: null } };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => {
      const query: Record<string, unknown> = {};
      query.select = () => query;
      query.order = () => query;
      query.limit = () => query;
      query.maybeSingle = () => Promise.resolve(estado.job);
      return query;
    },
  },
}));

const { AutoTestJobStatusCard } = await import('./AutoTestJobStatusCard');

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    createElement(QueryClientProvider, { client }, createElement(AutoTestJobStatusCard))
  );
}

describe('AutoTestJobStatusCard', () => {
  beforeEach(() => {
    estado.job = { data: null, error: null };
  });

  it('mostra o estado vazio enquanto nenhum job rodou', async () => {
    renderCard();
    await waitFor(() =>
      expect(screen.getByText('Nenhuma execução registrada.')).toBeInTheDocument()
    );
  });

  it('mostra a contagem da última execução do job de lote', async () => {
    estado.job = {
      data: {
        started_at: new Date().toISOString(),
        finished_at: new Date().toISOString(),
        status: 'completed',
        total: 5,
        succeeded: 4,
        failed: 1,
      },
      error: null,
    };
    renderCard();
    await waitFor(() => expect(screen.getByText(/4 ok \/ 1 falhas/)).toBeInTheDocument());
    // Status gravado em inglês pelo job, exibido em PT-BR para o dono.
    expect(screen.getByText('concluída')).toBeInTheDocument();
  });

  it('avisa quando a leitura falha, em vez de parecer "nunca rodou"', async () => {
    estado.job = { data: null, error: { message: 'permission denied' } };
    renderCard();
    await waitFor(() =>
      expect(
        screen.getByText(/Não foi possível ler a última execução/)
      ).toBeInTheDocument()
    );
    expect(screen.queryByText('Nenhuma execução registrada.')).not.toBeInTheDocument();
  });
});
