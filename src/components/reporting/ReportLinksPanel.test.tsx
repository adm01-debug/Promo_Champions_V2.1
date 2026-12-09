import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', async () => {
  const { criarClienteMock } = await import('@/test/supabaseTabelasMock');
  return {
    supabase: { from: (t: string) => criarClienteMock(estado.respostas).from(t) },
  };
});

import { ReportLinksPanel } from './ReportLinksPanel';

const renderPanel = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ReportLinksPanel />
    </QueryClientProvider>
  );

const link = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  report_id: 'r1',
  public_token: `tok-${id}`,
  expires_at: null,
  allowed_domains: ['app.empresa.com'],
  view_count: 7,
  last_viewed_at: null,
  is_active: true,
  created_at: '2026-12-01T00:00:00Z',
  ...extra,
});

describe('ReportLinksPanel', () => {
  beforeEach(() => {
    estado.respostas = {};
  });

  it('vazio', async () => {
    renderPanel();
    expect(await screen.findByText('Nenhum link criado.')).toBeInTheDocument();
  });

  it('erro de leitura', async () => {
    estado.respostas.embedded_report_tokens = { data: null, error: { message: 'boom' } };
    renderPanel();
    expect(
      await screen.findByText(/Não foi possível carregar os links/)
    ).toBeInTheDocument();
  });

  it('mostra situação, domínios e contagem; só links ainda ativos oferecem revogar', async () => {
    estado.respostas.custom_reports = {
      data: [
        { id: 'r1', name: 'Pipeline', entity: 'sales', config: {}, is_shared: false },
      ],
      error: null,
    };
    estado.respostas.embedded_report_tokens = {
      data: [
        link('1'),
        link('2', { is_active: false }),
        link('3', { expires_at: '2020-01-01T00:00:00Z' }),
      ],
      error: null,
    };
    renderPanel();
    expect(await screen.findAllByText('Pipeline')).toHaveLength(3);
    expect(screen.getByText('Ativo')).toBeInTheDocument();
    expect(screen.getByText('Revogado')).toBeInTheDocument();
    expect(screen.getByText('Expirado')).toBeInTheDocument();
    expect(screen.getAllByText('app.empresa.com')).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: /Revogar/ })).toHaveLength(2);
  });
});
