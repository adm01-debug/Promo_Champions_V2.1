import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  resposta: { data: [] as unknown[], error: null as { message: string } | null },
}));

vi.mock('@/integrations/supabase/client', () => {
  const cadeia: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'order']) cadeia[m] = () => cadeia;
  cadeia.limit = () => Promise.resolve(estado.resposta);
  return { supabase: { from: () => cadeia } };
});

import { QuoteConversionFailuresCard } from './QuoteConversionFailuresCard';

const renderCard = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <QuoteConversionFailuresCard />
    </QueryClientProvider>
  );

describe('QuoteConversionFailuresCard', () => {
  beforeEach(() => {
    estado.resposta = { data: [], error: null };
  });

  it('mostra as falhas com código, orçamento e mensagem', async () => {
    estado.resposta = {
      data: [
        {
          id: 'a1',
          quote_id: '12345678-aaaa',
          error_code: 'DUPLICATE',
          error_message: 'pedido já existe',
          latency_ms: 120.4,
          created_at: '2026-12-08T10:00:00Z',
        },
      ],
      error: null,
    };
    renderCard();
    expect(await screen.findByText('DUPLICATE')).toBeInTheDocument();
    expect(screen.getByText('pedido já existe')).toBeInTheDocument();
    expect(screen.getByText('12345678')).toBeInTheDocument();
  });

  it('vazio', async () => {
    renderCard();
    expect(await screen.findByText('Nenhuma falha registrada.')).toBeInTheDocument();
  });

  it('erro', async () => {
    estado.resposta = { data: [], error: { message: 'permission denied' } };
    renderCard();
    expect(await screen.findByText(/permission denied/)).toBeInTheDocument();
  });
});
