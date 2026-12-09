import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
  upsert: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  LineChart: () => <div data-testid="grafico" />,
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
}));
vi.mock('@/integrations/supabase/client', async () => {
  const { criarClienteMock } = await import('@/test/supabaseTabelasMock');
  return {
    supabase: {
      from: (t: string) => ({
        ...criarClienteMock(estado.respostas).from(t),
        upsert: (...a: unknown[]) => {
          estado.upsert(...a);
          return Promise.resolve({ error: null });
        },
      }),
    },
  };
});

import { PositionEvolutionCard } from './PositionEvolutionCard';

const placar = [{ salesperson_id: 'a', progress: 50, total_sales: 10, deals_count: 1 }];

function renderCard(isAdmin = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <PositionEvolutionCard
        seasonId="s1"
        salespersonId="a"
        placar={placar}
        isAdmin={isAdmin}
      />
    </QueryClientProvider>
  );
}

describe('PositionEvolutionCard', () => {
  beforeEach(() => {
    estado.respostas = {};
    estado.upsert.mockReset();
  });

  it('vazio explica de onde vem o histórico', async () => {
    renderCard();
    expect(await screen.findByText(/primeiro check-in diário/)).toBeInTheDocument();
  });

  it('mostra melhor posição e ganho de posições com dados', async () => {
    estado.respostas.race_daily_snapshots = {
      data: [
        {
          snapshot_date: '2026-12-01',
          salesperson_id: 'a',
          rank: 5,
          progress: 10,
          total_sales: 0,
          deals_count: 0,
          score: null,
        },
        {
          snapshot_date: '2026-12-02',
          salesperson_id: 'a',
          rank: 2,
          progress: 30,
          total_sales: 0,
          deals_count: 0,
          score: null,
        },
      ],
      error: null,
    };
    renderCard();
    expect(await screen.findByText('#2')).toBeInTheDocument();
    expect(screen.getByText(/\+3 posições/)).toBeInTheDocument();
    expect(screen.getByTestId('grafico')).toBeInTheDocument();
  });

  it('erro de leitura aparece', async () => {
    estado.respostas.race_daily_snapshots = { data: null, error: { message: 'boom' } };
    renderCard();
    expect(
      await screen.findByText(/Não foi possível carregar o histórico/)
    ).toBeInTheDocument();
  });

  it('admin captura o snapshot de hoje; não-admin não vê o botão', async () => {
    const { unmount } = renderCard(false);
    await screen.findByText(/primeiro check-in diário/);
    expect(
      screen.queryByRole('button', { name: /Capturar snapshot/ })
    ).not.toBeInTheDocument();
    unmount();
    renderCard(true);
    await userEvent.click(
      await screen.findByRole('button', { name: /Capturar snapshot/ })
    );
    await waitFor(() => expect(estado.upsert).toHaveBeenCalled());
    expect(estado.upsert.mock.calls[0]![0][0]).toMatchObject({
      season_id: 's1',
      rank: 1,
    });
  });
});
