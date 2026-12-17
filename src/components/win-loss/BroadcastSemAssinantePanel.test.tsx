import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Radix Select depende de APIs de ponteiro que o jsdom nao implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const db = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  error: null as { message: string } | null,
  chamadas: [] as { metodo: string; args: unknown[] }[],
}));

vi.mock('@/integrations/supabase/client', () => {
  const make = () => {
    const q: Record<string, unknown> = {};
    const registra =
      (metodo: string) =>
      (...args: unknown[]) => {
        db.chamadas.push({ metodo, args });
        return q;
      };
    Object.assign(q, {
      select: registra('select'),
      eq: registra('eq'),
      gte: registra('gte'),
      order: registra('order'),
      limit: registra('limit'),
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve({ data: db.rows, error: db.error }).then(resolve),
    });
    return q;
  };
  return { supabase: { from: () => make() } };
});

import { BroadcastSemAssinantePanel } from './BroadcastSemAssinantePanel';

function renderPainel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BroadcastSemAssinantePanel />
    </QueryClientProvider>
  );
}

function linha(over: Record<string, unknown> = {}) {
  return {
    id: crypto.randomUUID(),
    event: 'sale.won',
    request_id: 'req-1',
    active_subscriptions_count: 0,
    metadata: { reason: 'no_active_subscriptions' },
    created_at: '2026-12-10T10:00:00Z',
    ...over,
  };
}

beforeEach(() => {
  db.rows = [];
  db.error = null;
  db.chamadas = [];
});

describe('BroadcastSemAssinantePanel', () => {
  it('agrupa por evento e lista cada ocorrência com o motivo', async () => {
    db.rows = [
      linha({ event: 'sale.won', created_at: '2026-12-12T10:00:00Z' }),
      linha({ event: 'sale.won', created_at: '2026-12-11T10:00:00Z' }),
      linha({
        event: 'sale.lost',
        active_subscriptions_count: 3,
        metadata: { reason: 'no_event_match' },
        request_id: 'req-9',
      }),
    ];
    renderPainel();

    expect(await screen.findByText('3 evento(s) sem assinante')).toBeInTheDocument();
    // sale.won aparece 2x e vem antes de sale.lost no resumo.
    expect(screen.getByText('2x')).toBeInTheDocument();
    expect(screen.getByText('1x')).toBeInTheDocument();
    expect(screen.getAllByText('Nenhuma assinatura ativa').length).toBeGreaterThan(0);
    expect(
      screen.getAllByText('Assinatura ativa não escuta este evento').length
    ).toBeGreaterThan(0);
    expect(screen.getByText('req-9')).toBeInTheDocument();
  });

  it('filtra pela métrica do detector e pela janela padrão de 30 dias', async () => {
    db.rows = [linha()];
    renderPainel();
    await screen.findByText('1 evento(s) sem assinante');

    expect(db.chamadas).toContainEqual({
      metodo: 'eq',
      args: ['metric', 'broadcast_no_subscribers'],
    });
    expect(db.chamadas.some(c => c.metodo === 'gte' && c.args[0] === 'created_at')).toBe(
      true
    );
  });

  it('não corta por data quando a janela é "tudo que está guardado"', async () => {
    db.rows = [linha()];
    renderPainel();
    await screen.findByText('1 evento(s) sem assinante');

    db.chamadas = [];
    await userEvent.click(screen.getByRole('combobox', { name: 'Janela de tempo' }));
    await userEvent.click(
      await screen.findByRole('option', { name: 'Tudo que está guardado' })
    );

    await waitFor(() => expect(db.chamadas.some(c => c.metodo === 'limit')).toBe(true));
    expect(db.chamadas.some(c => c.metodo === 'gte')).toBe(false);
  });

  it('marca motivo não registrado quando o metadata não traz reason', async () => {
    db.rows = [linha({ metadata: {} })];
    renderPainel();

    expect((await screen.findAllByText('Motivo não registrado')).length).toBeGreaterThan(
      0
    );
  });

  it('avisa quando nenhum evento ficou sem assinante', async () => {
    renderPainel();
    expect(
      await screen.findByText('Nenhum evento ficou sem assinante nesta janela.')
    ).toBeInTheDocument();
  });

  it('explica que a leitura é restrita a admin quando a consulta falha', async () => {
    db.error = { message: 'permission denied' };
    renderPainel();

    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText(/leitura é restrita a admin/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });
});
