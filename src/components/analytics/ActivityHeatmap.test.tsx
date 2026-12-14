import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const estado = vi.hoisted(() => ({
  resposta: { data: [] as unknown, error: null as { message: string } | null },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: { id: 'sp1' } }),
}));

vi.mock('@/integrations/supabase/client', () => {
  const chain: Record<string, unknown> = {};
  Object.assign(chain, {
    select: () => chain,
    is: () => chain,
    eq: () => chain,
    gte: () => chain,
    then: (onFulfilled: (v: unknown) => unknown) =>
      Promise.resolve(estado.resposta).then(onFulfilled),
  });
  return { supabase: { from: () => chain } };
});

import { ActivityHeatmap } from './ActivityHeatmap';

function renderComponent() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ActivityHeatmap />
    </QueryClientProvider>
  );
}

describe('ActivityHeatmap', () => {
  beforeEach(() => {
    estado.resposta = { data: [], error: null };
  });

  it('mostra aviso de falha em vez de heatmap zerado sem explicação', async () => {
    estado.resposta = { data: null, error: { message: 'timeout' } };

    renderComponent();

    expect(
      await screen.findByText(/não foi possível carregar as atividades/i)
    ).toBeInTheDocument();
  });

  it('leitura bem-sucedida não mostra o aviso de falha', async () => {
    estado.resposta = { data: [{ created_at: new Date().toISOString() }], error: null };

    renderComponent();

    expect(await screen.findByText(/atividades/)).toBeInTheDocument();
    expect(screen.queryByText(/não foi possível carregar/i)).not.toBeInTheDocument();
  });
});
