import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Sale } from '@/types/sales';

type ConversationRow = {
  id: string;
  sale_id: string;
  direction: string | null;
  body: string | null;
  status: string | null;
  sent_at: string | null;
};

const estado: {
  linhas: ConversationRow[];
  erro: { message: string } | null;
  erroGravacao: { message: string } | null;
} = {
  linhas: [],
  erro: null,
  erroGravacao: null,
};

const toast = vi.hoisted(() => ({ success: vi.fn(), warning: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

vi.mock('@/integrations/supabase/client', () => {
  const builder = (table: string) => {
    const query = {
      select: () => query,
      eq: () => query,
      order: () => query,
      maybeSingle: () =>
        Promise.resolve({ data: { phone: '5511999990000' }, error: null }),
      insert: (payload: Record<string, unknown>) => {
        if (table === 'whatsapp_conversations') {
          if (estado.erroGravacao) {
            return Promise.resolve({ data: null, error: estado.erroGravacao });
          }
          estado.linhas = [
            ...estado.linhas,
            { id: `linha-${estado.linhas.length + 1}`, ...payload } as ConversationRow,
          ];
        }
        return Promise.resolve({ data: null, error: null });
      },
      update: () => ({ eq: () => Promise.resolve({ data: null, error: null }) }),
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve(
          estado.erro
            ? { data: null, error: estado.erro }
            : { data: estado.linhas, error: null }
        ).then(resolve),
    };
    return query;
  };

  return {
    supabase: {
      from: (table: string) => builder(table),
      auth: {
        getUser: () => Promise.resolve({ data: { user: { id: 'user-1' } }, error: null }),
      },
      functions: { invoke: () => Promise.resolve({ data: { ok: true }, error: null }) },
    },
  };
});

const { WhatsAppDialog } = await import('./WhatsAppDialog');

const venda: Sale = {
  id: '1234',
  fullId: 'venda-1',
  cliente: 'Acme Brindes',
  produto: 'Caneca Personalizada',
  valor: 1200,
  status: 'negotiation',
  statusLabel: 'Em negociação',
  data: '2026-12-17',
  created_at: '2026-12-17T10:00:00.000Z',
  client_id: 'cliente-1',
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

function renderDialog() {
  return render(<WhatsAppDialog open onOpenChange={vi.fn()} sale={venda} />, { wrapper });
}

beforeEach(() => {
  estado.linhas = [];
  estado.erro = null;
  estado.erroGravacao = null;
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('WhatsAppDialog — histórico da conversa', () => {
  it('mostra na tela as mensagens já registradas na venda', async () => {
    estado.linhas = [
      {
        id: 'linha-1',
        sale_id: 'venda-1',
        direction: 'outbound',
        body: 'Olá Acme, seguem os valores da caneca.',
        status: 'sent',
        sent_at: '2026-12-16T13:00:00.000Z',
      },
      {
        id: 'linha-2',
        sale_id: 'venda-1',
        direction: 'inbound',
        body: 'Recebi, vou avaliar com o time.',
        status: 'received',
        sent_at: '2026-12-16T15:30:00.000Z',
      },
    ];

    renderDialog();

    expect(
      await screen.findByText('Olá Acme, seguem os valores da caneca.')
    ).toBeInTheDocument();
    expect(screen.getByText('Recebi, vou avaliar com o time.')).toBeInTheDocument();
  });

  it('avisa quando a venda ainda não tem mensagem registrada', async () => {
    renderDialog();

    expect(
      await screen.findByText(/nenhuma mensagem registrada nesta venda/i)
    ).toBeInTheDocument();
  });

  it('mostra o erro de leitura em vez de fingir conversa vazia', async () => {
    estado.erro = { message: 'permission denied' };

    renderDialog();

    expect(
      await screen.findByText(/não foi possível carregar o histórico/i)
    ).toBeInTheDocument();
  });

  it('acrescenta a mensagem recém-enviada ao histórico sem recarregar a tela', async () => {
    renderDialog();

    expect(
      await screen.findByText(/nenhuma mensagem registrada nesta venda/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Proposta enviada, aguardo retorno.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /disparar agora/i }));

    await waitFor(() =>
      expect(
        screen.getAllByText('Proposta enviada, aguardo retorno.').length
      ).toBeGreaterThan(0)
    );
  });

  it('avisa que enviou sem registrar quando o banco recusa o histórico', async () => {
    estado.erroGravacao = { message: 'row-level security' };
    const onOpenChange = vi.fn();
    render(<WhatsAppDialog open onOpenChange={onOpenChange} sale={venda} />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /disparar agora/i }));

    await waitFor(() =>
      expect(toast.warning).toHaveBeenCalledWith(
        expect.stringMatching(/não registrada no histórico da venda\. Não reenvie/)
      )
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    // Fecha o diálogo para não provocar reenvio.
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
