import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}));

const {
  useCronJobs,
  useWalHealth,
  useSecurityDefinerExposure,
  useTopQueries,
  mensagemDeErro,
  exposicaoArriscada,
} = await import('./usePlatformDiagnostics');

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('usePlatformDiagnostics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lê os jobs agendados pela RPC fn_list_cron_jobs', async () => {
    mocks.rpc.mockResolvedValue({
      data: [
        {
          jobid: 1,
          jobname: 'compute-forecast-accuracy',
          schedule: '45 6 * * *',
          command: 'select net.http_post(...)',
          active: true,
        },
      ],
      error: null,
    });

    const { result } = renderHook(() => useCronJobs(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mocks.rpc).toHaveBeenCalledWith('fn_list_cron_jobs');
    expect(result.current.data?.[0]?.jobname).toBe('compute-forecast-accuracy');
  });

  it('devolve a primeira linha de fn_admin_wal_health, ou null quando vem vazio', async () => {
    mocks.rpc.mockResolvedValue({
      data: [
        {
          db_size: '1200 MB',
          wal_dir_size: '80 MB',
          active_slots: 1,
          inactive_slots: 0,
          max_slot_lag_bytes: '2048',
          long_running_tx_count: 0,
          oldest_tx_age_seconds: 12,
        },
      ],
      error: null,
    });

    const comDados = renderHook(() => useWalHealth(), { wrapper });
    await waitFor(() => expect(comDados.result.current.isSuccess).toBe(true));
    expect(comDados.result.current.data?.db_size).toBe('1200 MB');

    mocks.rpc.mockResolvedValue({ data: [], error: null });
    const semDados = renderHook(() => useWalHealth(), { wrapper });
    await waitFor(() => expect(semDados.result.current.isSuccess).toBe(true));
    expect(semDados.result.current.data).toBeNull();
  });

  it('converte schema_name e function_name, que vêm como `name` do Postgres', async () => {
    mocks.rpc.mockResolvedValue({
      data: [
        {
          schema_name: 'public',
          function_name: 'has_role',
          args: 'uuid, app_role',
          has_search_path: true,
          anon_can_execute: false,
          authenticated_can_execute: true,
          service_role_can_execute: true,
        },
      ],
      error: null,
    });

    const { result } = renderHook(() => useSecurityDefinerExposure(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.[0]?.schema_name).toBe('public');
    expect(result.current.data?.[0]?.function_name).toBe('has_role');
  });

  it('passa o limite pedido para admin_top_queries', async () => {
    mocks.rpc.mockResolvedValue({ data: [], error: null });

    const { result } = renderHook(() => useTopQueries(5), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mocks.rpc).toHaveBeenCalledWith('admin_top_queries', { _limit: 5 });
  });

  it('traduz o 42501 da RPC em recado de permissão', () => {
    expect(mensagemDeErro({ message: 'access denied' })).toBe(
      'Só admin pode ver o diagnóstico da plataforma.'
    );
    expect(
      mensagemDeErro({ message: 'relation "pg_stat_statements" does not exist' })
    ).toBe('A extensão pg_stat_statements não está ativa neste banco.');
    expect(mensagemDeErro(null)).toBe('Falha ao carregar o diagnóstico.');
  });

  it('marca para revisão função executável por visitante ou sem search_path fixo', () => {
    const base = {
      schema_name: 'public',
      function_name: 'f',
      args: null,
      has_search_path: true,
      anon_can_execute: false,
      authenticated_can_execute: true,
      service_role_can_execute: true,
    };

    expect(exposicaoArriscada(base)).toBe(false);
    expect(exposicaoArriscada({ ...base, anon_can_execute: true })).toBe(true);
    expect(exposicaoArriscada({ ...base, has_search_path: false })).toBe(true);
  });
});
