import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: mocks.rpc },
}));

function envoltorio() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

describe('mensagemDeErro', () => {
  it('traduz falta de permissão', async () => {
    const { mensagemDeErro } = await import('./useBulkJobSummary');
    expect(mensagemDeErro({ message: 'permission denied for function' })).toContain(
      'não tem permissão'
    );
    expect(mensagemDeErro({ message: 'violates row-level security policy' })).toContain(
      'não tem permissão'
    );
  });

  it('repassa mensagem desconhecida e cai no texto padrão sem mensagem', async () => {
    const { mensagemDeErro } = await import('./useBulkJobSummary');
    expect(mensagemDeErro({ message: 'statement timeout' })).toBe('statement timeout');
    expect(mensagemDeErro(null)).toBe('Não foi possível carregar o resumo do lote.');
    expect(mensagemDeErro({ message: 42 })).toBe(
      'Não foi possível carregar o resumo do lote.'
    );
  });
});

describe('useBulkJobSummary', () => {
  beforeEach(() => {
    mocks.rpc.mockReset();
  });

  it('chama a RPC com o argumento do contrato e traduz as colunas', async () => {
    mocks.rpc.mockResolvedValue({
      data: [{ total: 40, approved: 31, sent: 28, errored: 2, pending: 1 }],
      error: null,
    });
    const { useBulkJobSummary } = await import('./useBulkJobSummary');
    const { result } = renderHook(() => useBulkJobSummary('job-1'), {
      wrapper: envoltorio(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('get_bulk_job_summary', {
      _job_id: 'job-1',
    });
    expect(result.current.data).toEqual({
      total: 40,
      aprovados: 31,
      enviados: 28,
      comErro: 2,
      pendentes: 1,
    });
  });

  it('devolve nulo quando a RPC não retorna linha', async () => {
    mocks.rpc.mockResolvedValue({ data: [], error: null });
    const { useBulkJobSummary } = await import('./useBulkJobSummary');
    const { result } = renderHook(() => useBulkJobSummary('job-2'), {
      wrapper: envoltorio(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it('propaga erro da RPC', async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { message: 'permission denied for function get_bulk_job_summary' },
    });
    const { useBulkJobSummary } = await import('./useBulkJobSummary');
    const { result } = renderHook(() => useBulkJobSummary('job-3'), {
      wrapper: envoltorio(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('não chama a RPC sem jobId nem quando desabilitado', async () => {
    const { useBulkJobSummary } = await import('./useBulkJobSummary');
    renderHook(() => useBulkJobSummary(undefined), { wrapper: envoltorio() });
    renderHook(() => useBulkJobSummary('job-4', false), { wrapper: envoltorio() });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
