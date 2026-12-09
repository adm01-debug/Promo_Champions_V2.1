import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  q: { data: [] as unknown[], isLoading: false, isError: false, refetch: vi.fn() },
}));

vi.mock('@/hooks/customer-success/useProductUsage', async importOriginal => {
  const real =
    await importOriginal<typeof import('@/hooks/customer-success/useProductUsage')>();
  return { ...real, useEventosDeUso: () => estado.q };
});

import { ProductUsageEventsPanel } from './ProductUsageEventsPanel';

const nome = (id: string) => (id === 'a1' ? 'Acme' : 'Beta');

describe('ProductUsageEventsPanel', () => {
  beforeEach(() => {
    estado.q = { data: [], isLoading: false, isError: false, refetch: vi.fn() };
  });

  it('mostra funcionalidade × eventos por conta', () => {
    estado.q.data = [
      {
        account_id: 'a1',
        user_email: 'x@a.com',
        feature_key: 'relatorios',
        event_type: 'feature_use',
        occurred_at: '2026-12-03T10:00:00Z',
      },
      {
        account_id: 'a1',
        user_email: 'y@a.com',
        feature_key: 'relatorios',
        event_type: 'feature_use',
        occurred_at: '2026-12-04T10:00:00Z',
      },
      {
        account_id: 'a2',
        user_email: null,
        feature_key: 'pedidos',
        event_type: 'feature_use',
        occurred_at: '2026-12-04T10:00:00Z',
      },
    ];
    render(<ProductUsageEventsPanel nomeDaConta={nome} />);
    expect(screen.getByText('Acme')).toBeTruthy();
    expect(screen.getByText('2 eventos')).toBeTruthy();
    expect(screen.getByText('relatorios')).toBeTruthy();
    expect(screen.getByText('Beta')).toBeTruthy();
  });

  it('estado vazio', () => {
    render(<ProductUsageEventsPanel nomeDaConta={nome} />);
    expect(
      screen.getByText('Nenhum evento de uso registrado nos últimos 30 dias.')
    ).toBeTruthy();
  });

  it('estado de erro com nova tentativa', async () => {
    estado.q.isError = true;
    render(<ProductUsageEventsPanel nomeDaConta={nome} />);
    expect(screen.getByText('Não foi possível carregar os eventos de uso.')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(estado.q.refetch).toHaveBeenCalled();
  });
});
