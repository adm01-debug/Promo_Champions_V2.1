import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  rpc: { data: [] as unknown, error: null as { message: string } | null },
  execucao: { data: null as unknown, error: null as { message: string } | null },
}));

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('@/components/reporting/EmbeddedReportView', () => ({
  EmbeddedReportView: ({ payload }: { payload: { rows: unknown[] } }) => (
    <div data-testid="visao">{payload.rows.length} linhas na visão</div>
  ),
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: () => Promise.resolve(estado.rpc),
    functions: { invoke: () => Promise.resolve(estado.execucao) },
  },
}));

import EmbeddedReportByTokenPage from './EmbeddedReportByTokenPage';

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/relatorios-custom/link/abc']}>
        <Routes>
          <Route
            path="/relatorios-custom/link/:token"
            element={<EmbeddedReportByTokenPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const valido = {
  report_id: 'r1',
  report_name: 'Pipeline da semana',
  report_entity: 'sales',
  report_config: {},
  is_valid: true,
  reason: null,
};

describe('EmbeddedReportByTokenPage', () => {
  beforeEach(() => {
    estado.rpc = { data: [], error: null };
    estado.execucao = { data: null, error: null };
  });

  it('mostra o motivo quando o token é inválido/expirado', async () => {
    estado.rpc = {
      data: [{ ...valido, report_id: null, is_valid: false, reason: 'Token expirado' }],
      error: null,
    };
    renderPage();
    expect(await screen.findByText('Link indisponível')).toBeInTheDocument();
    expect(screen.getByText('Token expirado')).toBeInTheDocument();
  });

  it('erro da RPC aparece', async () => {
    estado.rpc = { data: null, error: { message: 'permission denied' } };
    renderPage();
    expect(await screen.findByText('Não foi possível abrir o link')).toBeInTheDocument();
  });

  it('renderiza o relatório quando o link é válido', async () => {
    estado.rpc = { data: [valido], error: null };
    estado.execucao = {
      data: { ok: true, rows: [{ a: 1 }, { a: 2 }], total: 2, viz_type: 'table' },
      error: null,
    };
    renderPage();
    expect(await screen.findByText('Pipeline da semana')).toBeInTheDocument();
    expect(screen.getByTestId('visao')).toHaveTextContent('2 linhas na visão');
  });

  it('relatório sem linhas mostra estado vazio', async () => {
    estado.rpc = { data: [valido], error: null };
    estado.execucao = {
      data: { ok: true, rows: [], total: 0, viz_type: 'table' },
      error: null,
    };
    renderPage();
    expect(await screen.findByText(/não retornou linhas/)).toBeInTheDocument();
  });

  it('falha ao executar o relatório mostra aviso', async () => {
    estado.rpc = { data: [valido], error: null };
    estado.execucao = {
      data: { ok: false, error: 'sem permissão no relatório', rows: [] },
      error: null,
    };
    renderPage();
    expect(
      await screen.findByText('Não foi possível carregar o relatório')
    ).toBeInTheDocument();
    expect(screen.getByText('sem permissão no relatório')).toBeInTheDocument();
  });
});
