import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allowConsoleError } from '@/test/consoleGuard';

const rpc = vi.fn();
const invoke = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();
const toastInfo = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpc(...args),
    functions: { invoke: (...args: unknown[]) => invoke(...args) },
    auth: {
      mfa: {
        listFactors: vi.fn(async () => ({ data: { all: [], totp: [] } })),
        getAuthenticatorAssuranceLevel: vi.fn(async () => ({ data: null })),
        unenroll: vi.fn(),
        enroll: vi.fn(),
        challengeAndVerify: vi.fn(),
      },
    },
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1', email: 'u@example.com' } }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
    info: (...a: unknown[]) => toastInfo(...a),
  },
}));

import { useMFA } from './useMFA';

describe('useMFA.setupSMS', () => {
  beforeEach(() => {
    rpc.mockReset();
    invoke.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
    toastInfo.mockReset();
  });

  it('anuncia o envio apenas quando a entrega confirma o envio', async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    invoke.mockResolvedValue({ data: { status: 'enviado' }, error: null });

    const { result } = renderHook(() => useMFA());
    await waitFor(() => expect(result.current).toBeTruthy());

    let ok = false;
    await act(async () => {
      ok = await result.current.setupSMS('+5511999999999');
    });

    expect(ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('setup_sms_mfa', { p_phone: '+5511999999999' });
    expect(invoke).toHaveBeenCalledWith('mfa-sms-code', { body: {} });
    expect(toastSuccess).toHaveBeenCalledWith(
      expect.stringContaining('Código enviado por SMS')
    );
  });

  it('não afirma envio quando o canal SMS não está configurado', async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    invoke.mockResolvedValue({ data: { status: 'sem_canal_sms' }, error: null });

    const { result } = renderHook(() => useMFA());
    await waitFor(() => expect(result.current).toBeTruthy());

    let ok = true;
    await act(async () => {
      ok = await result.current.setupSMS('+5511999999999');
    });

    // Antes da correção a tela dizia "Código enviado" e retornava true mesmo
    // sem nada sair do servidor.
    expect(ok).toBe(false);
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      expect.stringContaining('não está configurado')
    );
  });

  it('não afirma envio quando o provedor falha', async () => {
    // O hook registra o erro no console em DEV; a exceção é intencional aqui.
    allowConsoleError('Error setting up SMS');
    rpc.mockResolvedValue({ data: true, error: null });
    invoke.mockResolvedValue({ data: null, error: new Error('boom') });

    const { result } = renderHook(() => useMFA());
    await waitFor(() => expect(result.current).toBeTruthy());

    let ok = true;
    await act(async () => {
      ok = await result.current.setupSMS('+5511999999999');
    });

    expect(ok).toBe(false);
    expect(toastSuccess).not.toHaveBeenCalled();
  });
});
