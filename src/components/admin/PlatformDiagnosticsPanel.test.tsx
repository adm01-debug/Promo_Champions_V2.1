import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}));

const { PlatformDiagnosticsPanel } = await import('./PlatformDiagnosticsPanel');

function Wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

function renderPanel() {
  return render(
    <Wrapper>
      <PlatformDiagnosticsPanel />
    </Wrapper>
  );
}

const WAL = {
  db_size: '1200 MB',
  wal_dir_size: '80 MB',
  active_slots: 1,
  inactive_slots: 2,
  max_slot_lag_bytes: '2048',
  long_running_tx_count: 1,
  oldest_tx_age_seconds: 3600,
};

const JOB = {
  jobid: 7,
  jobname: 'compute-forecast-accuracy',
  schedule: '45 6 * * *',
  command: 'select 1',
  active: false,
};

const EXPOSICAO = {
  schema_name: 'public',
  function_name: 'get_public_ranking',
  args: null,
  has_search_path: false,
  anon_can_execute: true,
  authenticated_can_execute: true,
  service_role_can_execute: true,
};

const QUERY = {
  query: 'select * from sales where id = $1',
  calls: 42,
  total_exec_ms: 1000,
  mean_exec_ms: 23.8,
  max_exec_ms: 140.2,
  rows_returned: 42,
  hit_ratio: 99.5,
};

function mockPorRpc(valores: Record<string, unknown>) {
  mocks.rpc.mockImplementation((nome: string) => {
    const resposta = valores[nome];
    if (resposta instanceof Error) {
      return Promise.resolve({ data: null, error: { message: resposta.message } });
    }
    return Promise.resolve({ data: resposta ?? [], error: null });
  });
}

describe('PlatformDiagnosticsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('mostra tamanho do banco, job desligado e função para revisar', async () => {
    mockPorRpc({
      fn_admin_wal_health: [WAL],
      fn_list_cron_jobs: [JOB],
      fn_admin_security_definer_exposure: [EXPOSICAO],
      admin_top_queries: [QUERY],
    });

    renderPanel();

    expect(await screen.findByText('1200 MB')).toBeInTheDocument();
    expect(await screen.findByText('compute-forecast-accuracy')).toBeInTheDocument();
    expect(await screen.findByText('Desligado')).toBeInTheDocument();
    expect(await screen.findByText('public.get_public_ranking')).toBeInTheDocument();
    expect(await screen.findByText('2 slot(s) inativo(s)')).toBeInTheDocument();
    expect(await screen.findByText('1 desligado(s)')).toBeInTheDocument();
    expect(await screen.findByText('1 para revisar')).toBeInTheDocument();
  });

  it('lista a consulta mais cara com média e pior tempo', async () => {
    mockPorRpc({
      fn_admin_wal_health: [WAL],
      fn_list_cron_jobs: [],
      fn_admin_security_definer_exposure: [],
      admin_top_queries: [QUERY],
    });

    renderPanel();

    expect(
      await screen.findByText('select * from sales where id = $1')
    ).toBeInTheDocument();
    expect(await screen.findByText('23.8')).toBeInTheDocument();
    expect(await screen.findByText('140.2')).toBeInTheDocument();
    expect(await screen.findByText('99.5%')).toBeInTheDocument();
  });

  it('mostra recado de permissão quando a RPC de consultas nega acesso', async () => {
    mockPorRpc({
      fn_admin_wal_health: [],
      fn_list_cron_jobs: [],
      fn_admin_security_definer_exposure: [],
      admin_top_queries: new Error('access denied'),
    });

    renderPanel();

    expect(
      await screen.findByText('Só admin pode ver o diagnóstico da plataforma.')
    ).toBeInTheDocument();
  });

  it('mostra estado vazio por seção quando o banco não devolve nada', async () => {
    mockPorRpc({
      fn_admin_wal_health: [],
      fn_list_cron_jobs: [],
      fn_admin_security_definer_exposure: [],
      admin_top_queries: [],
    });

    renderPanel();

    await waitFor(() =>
      expect(
        screen.getByText('Nenhum job agendado visível para o seu perfil.')
      ).toBeInTheDocument()
    );
    expect(
      screen.getByText('Sem dados de saúde do banco para o seu perfil.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Nenhuma função privilegiada visível para o seu perfil.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Sem estatísticas de consulta no momento.')
    ).toBeInTheDocument();
  });
});
