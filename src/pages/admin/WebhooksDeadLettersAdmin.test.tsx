import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  contagemFalhou: false,
}));

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('@/components/auth/ProtectedRoute', () => ({
  ProtectedRoute: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('@/components/transitions/PageTransition', () => ({
  PageTransition: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('@/components/shared/PageHeader', () => ({
  PageHeader: ({ title }: { title: React.ReactNode }) => <h1>{title}</h1>,
}));
vi.mock('@/hooks/win-loss/useWebhookSubscriptions', () => ({
  useWebhookSubscriptions: () => ({
    list: { data: [], isLoading: false },
    create: vi.fn(),
    toggle: vi.fn(),
    remove: vi.fn(),
    isCreating: false,
  }),
}));
vi.mock('@/hooks/win-loss/useDeadLettersCounts', () => ({
  useDeadLettersCounts: () => ({
    data: estado.contagemFalhou
      ? undefined
      : { pending: 0, replaying: 0, replayed: 0, archived: 0 },
    isError: estado.contagemFalhou,
    refetch: vi.fn(),
  }),
}));
vi.mock('@/hooks/win-loss/useDeadLetterErrorGroups', () => ({
  useDeadLetterErrorGroups: () => ({ data: [] }),
}));
vi.mock('@/components/win-loss/WebhookDeadLetterPanel', () => ({
  WebhookDeadLetterPanel: () => <div>painel</div>,
}));
vi.mock('@/components/win-loss/ReplayStatusByIdPanel', () => ({
  ReplayStatusByIdPanel: () => null,
}));
vi.mock('@/components/win-loss/ReplayInvocationsPanel', () => ({
  ReplayInvocationsPanel: () => null,
}));
vi.mock('@/components/win-loss/BroadcastSemAssinantePanel', () => ({
  BroadcastSemAssinantePanel: () => null,
}));

import WebhooksDeadLettersAdmin from './WebhooksDeadLettersAdmin';

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <WebhooksDeadLettersAdmin />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('WebhooksDeadLettersAdmin ? falha na contagem (E442)', () => {
  beforeEach(() => {
    estado.contagemFalhou = false;
  });

  it('n?o mostra zero quando a contagem falha: mostra ? e o aviso de erro', async () => {
    estado.contagemFalhou = true;

    renderPage();

    expect(
      await screen.findByText(/Nao foi possivel contar os dead-letters/)
    ).toBeTruthy();
    expect(screen.getByText('Tentar de novo')).toBeTruthy();
    // Os quatro contadores ficam "—" (desconhecido), nunca "0".
    expect(screen.getAllByText('\u2014').length).toBeGreaterThanOrEqual(4);
    expect(screen.queryByText('0')).toBeNull();
  });

  it('mostra zero quando a contagem carrega de verdade', async () => {
    renderPage();

    expect(await screen.findByText('Pendentes')).toBeTruthy();
    expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(4);
    expect(screen.queryByText(/Nao foi possivel contar os dead-letters/)).toBeNull();
  });
});
