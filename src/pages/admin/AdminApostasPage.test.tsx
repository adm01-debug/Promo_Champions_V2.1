import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  resposta: { data: [] as unknown, error: null as { message: string } | null },
  rpc: vi.fn(),
}));

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => {
  const q: Record<string, unknown> = {};
  const chain = () => q;
  Object.assign(q, {
    select: chain,
    order: chain,
    limit: chain,
    then: (ok: (v: unknown) => unknown) => Promise.resolve(estado.resposta).then(ok),
  });
  return { supabase: { from: () => q, rpc: (...a: unknown[]) => estado.rpc(...a) } };
});

import AdminApostasPage from './AdminApostasPage';

const aposta = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  salesperson_id: 's1',
  bet_type: 'deals',
  target_value: 5,
  current_value: 0,
  xp_wagered: 100,
  xp_multiplier: 2,
  status: 'active',
  description: null,
  ends_at: '2099-01-01T00:00:00Z',
  resolved_at: null,
  salespeople: { name: 'Ana Souza' },
  ...extra,
});

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdminApostasPage />
    </QueryClientProvider>
  );
}

describe('AdminApostasPage', () => {
  beforeEach(() => {
    estado.resposta = { data: [], error: null };
    estado.rpc.mockReset();
  });

  it('estado vazio', async () => {
    renderPage();
    expect(
      await screen.findByText('Nenhuma aposta registrada ainda.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Liquidar pendentes \(0\)/ })
    ).toBeDisabled();
  });

  it('erro de leitura aparece', async () => {
    estado.resposta = { data: null, error: { message: 'permission denied' } };
    renderPage();
    expect(
      await screen.findByText(/Não foi possível carregar as apostas/)
    ).toBeInTheDocument();
  });

  it('mostra as apostas e liquida depois da confirmação', async () => {
    estado.resposta = {
      data: [aposta('1', { current_value: 5 }), aposta('2')],
      error: null,
    };
    estado.rpc.mockResolvedValue({ data: { won: 1, lost: 0 }, error: null });
    renderPage();
    expect(await screen.findAllByText('Ana Souza')).toHaveLength(2);
    expect(screen.getByText('+200')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /Liquidar pendentes \(1\)/ })
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Liquidar' }));
    await waitFor(() =>
      expect(estado.rpc).toHaveBeenCalledWith('admin_settle_performance_bets')
    );
  });
});
