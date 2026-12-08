import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BloqueiosWebhookOrcamentos } from './BloqueiosWebhookOrcamentos';

const resposta: { data: unknown; error: unknown } = { data: [], error: null };
const eq = vi.fn();

vi.mock('@/integrations/supabase/client', () => {
  const cadeia: Record<string, unknown> = {};
  cadeia.select = () => cadeia;
  cadeia.eq = (...a: unknown[]) => {
    eq(...a);
    return cadeia;
  };
  cadeia.gte = () => cadeia;
  cadeia.order = () => cadeia;
  cadeia.limit = () => Promise.resolve(resposta);
  return { supabase: { from: () => cadeia } };
});

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <BloqueiosWebhookOrcamentos />
    </QueryClientProvider>
  );
}

describe('BloqueiosWebhookOrcamentos', () => {
  beforeEach(() => {
    eq.mockReset();
    resposta.error = null;
  });

  it('mostra estado vazio e filtra pela ação e por bloqueado', async () => {
    resposta.data = [];
    montar();
    expect(
      await screen.findByText(/nenhum bloqueio nas últimas 24h/i)
    ).toBeInTheDocument();
    expect(eq).toHaveBeenCalledWith('action', 'receive-quote-sync');
    expect(eq).toHaveBeenCalledWith('blocked', true);
  });

  it('agrupa por IP com a contagem', async () => {
    resposta.data = [
      {
        id: '1',
        identifier: '1.1.1.1',
        request_count: 300,
        created_at: '2026-12-07T10:00:00Z',
      },
      {
        id: '2',
        identifier: '1.1.1.1',
        request_count: 300,
        created_at: '2026-12-07T11:00:00Z',
      },
      {
        id: '3',
        identifier: 'unknown',
        request_count: 300,
        created_at: '2026-12-07T09:00:00Z',
      },
    ];
    montar();
    expect(await screen.findByText('1.1.1.1')).toBeInTheDocument();
    expect(screen.getByText('2 bloqueios')).toBeInTheDocument();
    expect(screen.getByText('IP não identificado')).toBeInTheDocument();
    expect(screen.getByText('1 bloqueio')).toBeInTheDocument();
  });

  it('avisa quando a consulta falha', async () => {
    resposta.error = new Error('rls');
    resposta.data = null;
    montar();
    expect(
      await screen.findByText(/não foi possível carregar os bloqueios/i)
    ).toBeInTheDocument();
  });
});
