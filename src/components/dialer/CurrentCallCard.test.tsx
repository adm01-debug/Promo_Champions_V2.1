import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

type Resultado = { data: unknown; error: unknown };

const limite = vi.hoisted(() => ({ ligacoes: 0 }));

vi.mock('@/hooks/sales/useLimiteDeLigacoes', () => ({
  useLimiteDeLigacoes: (saleIds: string[]) => ({
    limite: 3,
    ligacoesPorVenda: Object.fromEntries(saleIds.map(id => [id, limite.ligacoes])),
    isError: false,
  }),
}));

const estado: { sale: Resultado } = {
  sale: {
    data: { id: 's1', client_name: 'Acme Ltda', status: 'open', amount: 1000 },
    error: null,
  },
};

vi.mock('@/integrations/supabase/client', () => {
  const builder = (table: string) => {
    const query: Record<string, unknown> = {};
    query.select = () => query;
    query.eq = () => query;
    query.not = () => query;
    query.order = () => query;
    query.limit = () => query;
    query.maybeSingle = () => {
      if (table === 'sales') return Promise.resolve(estado.sale);
      return Promise.resolve({ data: null, error: null });
    };
    return query;
  };
  return { supabase: { from: (table: string) => builder(table) } };
});

vi.mock('@/hooks/dialer/usePowerDialer', () => ({
  useSnoozeItem: () => ({ mutate: vi.fn(), isPending: false }),
  useCallLogsForSale: () => ({ data: [] }),
}));

vi.mock('./ClickToCallButton', () => ({
  ClickToCallButton: () => null,
}));

const { CurrentCallCard } = await import('./CurrentCallCard');

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(CurrentCallCard, {
        itemId: 'item-1',
        saleId: 's1',
        score: 80,
        onSkip: vi.fn(),
      })
    )
  );
}

describe('CurrentCallCard', () => {
  beforeEach(() => {
    limite.ligacoes = 0;
    estado.sale = {
      data: { id: 's1', client_name: 'Acme Ltda', status: 'open', amount: 1000 },
      error: null,
    };
  });

  it('mostra o nome do cliente quando a leitura responde normalmente', async () => {
    renderCard();
    expect(await screen.findByText('Acme Ltda')).toBeTruthy();
  });

  it('avisa, sem esconder o card, quando o lead atingiu o limite de ligações', async () => {
    limite.ligacoes = 3;
    renderCard();
    expect(screen.getByRole('alert')).toHaveTextContent('3 hoje, máximo de 3');
    expect(await screen.findByRole('button', { name: /Pular/ })).toBeEnabled();
  });

  it('não avisa abaixo do limite', () => {
    limite.ligacoes = 2;
    renderCard();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('mostra aviso de falha em vez do traço de "sem nome" quando a leitura falha', async () => {
    estado.sale = { data: null, error: new Error('boom') };
    renderCard();
    expect(await screen.findByText('Falha ao carregar dados do cliente')).toBeTruthy();
  });
});
