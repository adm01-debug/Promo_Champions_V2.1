import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let resultadoDoHistorico: { data: unknown[] | null; error: unknown } = {
  data: [],
  error: null,
};

vi.mock('@/integrations/supabase/client', () => {
  const chain: Record<string, unknown> = {};
  const mesmo = () => chain;
  Object.assign(chain, {
    select: mesmo,
    eq: mesmo,
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
    order: mesmo,
    limit: mesmo,
    gte: mesmo,
    update: mesmo,
    neq: mesmo,
    single: () =>
      Promise.resolve({ data: { consecutive_days_threshold: 3 }, error: null }),
    then: (resolve: (valor: unknown) => unknown) =>
      Promise.resolve(resultadoDoHistorico).then(resolve),
  });
  return {
    supabase: {
      from: () => chain,
      auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u1' } } }) },
    },
  };
});

const { SDRAlertHistory } = await import('./SDRAlertHistory');

function renderHistorico() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SDRAlertHistory />
    </QueryClientProvider>
  );
}

describe('SDRAlertHistory', () => {
  beforeEach(() => {
    resultadoDoHistorico = { data: [], error: null };
  });

  it('falha de leitura nao aparece como "nenhum alerta"', async () => {
    resultadoDoHistorico = {
      data: null,
      error: { code: '42501', message: 'permission denied' },
    };
    renderHistorico();

    await waitFor(() =>
      expect(
        screen.getByText('Não foi possível carregar o histórico de alertas')
      ).toBeInTheDocument()
    );
    expect(
      screen.queryByText('Nenhum alerta no período selecionado')
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });

  it('periodo realmente sem alerta continua mostrando o estado vazio', async () => {
    renderHistorico();

    await waitFor(() =>
      expect(screen.getByText('Nenhum alerta no período selecionado')).toBeInTheDocument()
    );
    expect(
      screen.queryByText('Não foi possível carregar o histórico de alertas')
    ).not.toBeInTheDocument();
  });

  it('lista o alerta gravado pela edge function', async () => {
    resultadoDoHistorico = {
      data: [
        {
          id: 'a1',
          created_at: '2026-12-05T10:00:00Z',
          triggered_by: 'automatic',
          sdrs_notified: 2,
          threshold_used: 3,
          sdr_details: [{ id: 's1', name: 'Ana', consecutiveDays: 4 }],
          admin_emails: [],
        },
      ],
      error: null,
    };
    renderHistorico();

    await waitFor(() => expect(screen.getByText('SDRs notificados')).toBeInTheDocument());
    expect(screen.getByText('Threshold: 3d')).toBeInTheDocument();
  });
});
