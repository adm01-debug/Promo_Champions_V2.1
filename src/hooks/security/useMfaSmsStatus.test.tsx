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
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

describe('interpretarStatus', () => {
  it('lê o jsonb da RPC', async () => {
    const { interpretarStatus } = await import('./useMfaSmsStatus');
    expect(
      interpretarStatus({
        sms_enabled: true,
        phone_number: '+5511999999999',
        channel_ready: true,
        retry_after_seconds: 42,
      })
    ).toEqual({
      smsAtivo: true,
      telefone: '+5511999999999',
      canalPronto: true,
      segundosParaReenvio: 42,
    });
  });

  it('assume desligado e sem canal quando o campo falta ou vem torto', async () => {
    const { interpretarStatus } = await import('./useMfaSmsStatus');
    expect(interpretarStatus(null)).toEqual({
      smsAtivo: false,
      telefone: null,
      canalPronto: false,
      segundosParaReenvio: 0,
    });
    expect(
      interpretarStatus({
        sms_enabled: 'true',
        phone_number: 42,
        channel_ready: 1,
        retry_after_seconds: 'x',
      })
    ).toEqual({
      smsAtivo: false,
      telefone: null,
      canalPronto: false,
      segundosParaReenvio: 0,
    });
  });

  it('nunca devolve segundos negativos e arredonda para cima', async () => {
    const { interpretarStatus } = await import('./useMfaSmsStatus');
    expect(interpretarStatus({ retry_after_seconds: -5 }).segundosParaReenvio).toBe(0);
    expect(interpretarStatus({ retry_after_seconds: 1.2 }).segundosParaReenvio).toBe(2);
  });
});

describe('mensagemDeErro', () => {
  it('traduz sessão expirada e cai no texto padrão', async () => {
    const { mensagemDeErro } = await import('./useMfaSmsStatus');
    expect(mensagemDeErro({ message: 'unauthorized' })).toContain('Entre novamente');
    expect(mensagemDeErro({ message: 'permission denied for function' })).toContain(
      'Entre novamente'
    );
    expect(mensagemDeErro(null)).toBe(
      'Não foi possível consultar o status do envio por SMS.'
    );
  });
});

describe('useMfaSmsStatus', () => {
  beforeEach(() => mocks.rpc.mockReset());

  it('chama a RPC sem argumentos e devolve o status interpretado', async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        sms_enabled: false,
        phone_number: null,
        channel_ready: false,
        retry_after_seconds: 0,
      },
      error: null,
    });
    const { useMfaSmsStatus } = await import('./useMfaSmsStatus');
    const { result } = renderHook(() => useMfaSmsStatus(), { wrapper: envoltorio() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith('mfa_sms_status');
    expect(result.current.data?.canalPronto).toBe(false);
  });

  it('propaga erro da RPC e não consulta quando desabilitado', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'unauthorized' } });
    const { useMfaSmsStatus } = await import('./useMfaSmsStatus');
    const { result } = renderHook(() => useMfaSmsStatus(), { wrapper: envoltorio() });
    await waitFor(() => expect(result.current.isError).toBe(true));

    mocks.rpc.mockClear();
    renderHook(() => useMfaSmsStatus(false), { wrapper: envoltorio() });
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
