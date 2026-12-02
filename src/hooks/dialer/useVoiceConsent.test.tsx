import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * O que estes testes protegem
 *
 * A gravação de chamada só é ligada pela twilio-call-twiml quando
 * `has_phone_consent(telefone,'voice_recording')` responde true. Então duas
 * mentiras possíveis são caras:
 *
 * 1. dizer "consentimento registrado" para um telefone que não resolve nenhum
 *    cliente — a RPC grava zero linhas e a gravação continua desligada, mas o
 *    vendedor acha que registrou;
 * 2. tratar "ainda não sei" como "não consentido" e empurrar o vendedor a
 *    registrar consentimento de novo num telefone que já tem.
 */

const rpc = vi.fn();
const sucesso = vi.fn();
const erro = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: (...args: unknown[]) => rpc(...args) },
}));

vi.mock('sonner', () => ({ toast: { success: sucesso, error: erro } }));

const { useVoiceRecordingConsent, useRegisterVoiceConsent, useRevokeVoiceConsent } =
  await import('./useVoiceConsent');

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return createElement(QueryClientProvider, { client }, children);
}

describe('useVoiceConsent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client = new QueryClient({
      defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
    });
  });

  it('lê o consentimento pela mesma função que a edge function usa', async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    const { result } = renderHook(() => useVoiceRecordingConsent('+5511999990000'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.data).toBe(true));
    expect(rpc).toHaveBeenCalledWith('has_phone_consent', {
      p_phone: '+5511999990000',
      p_purpose: 'voice_recording',
    });
  });

  it('não consulta nada quando o telefone é ausente', () => {
    const { result } = renderHook(() => useVoiceRecordingConsent(null), { wrapper });
    expect(result.current.data).toBeUndefined();
    expect(rpc).not.toHaveBeenCalled();
  });

  it('recusa quando o telefone não resolve nenhum titular', async () => {
    rpc.mockResolvedValue({
      data: { clientes: 0, novos: 0, consentido: false },
      error: null,
    });
    const { result } = renderHook(() => useRegisterVoiceConsent(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({ telefone: '+5511000000000' })
      ).rejects.toThrow(/nenhum cliente cadastrado/i);
    });
    expect(sucesso).not.toHaveBeenCalled();
    expect(erro).toHaveBeenCalled();
  });

  it('registra o consentimento com a evidência e invalida a leitura do telefone', async () => {
    rpc.mockResolvedValue({
      data: { clientes: 2, novos: 2, consentido: true },
      error: null,
    });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useRegisterVoiceConsent(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        telefone: '+5511999990000',
        evidencia: 'autorizou verbalmente',
      });
    });

    expect(rpc).toHaveBeenCalledWith('register_voice_recording_consent', {
      p_phone: '+5511999990000',
      p_evidence: 'autorizou verbalmente',
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['voice-recording-consent', '+5511999990000'],
    });
    expect(sucesso).toHaveBeenCalledWith(expect.stringMatching(/2 cliente/));
  });

  it('avisa sem erro quando o consentimento já existia (idempotente)', async () => {
    rpc.mockResolvedValue({
      data: { clientes: 1, novos: 0, consentido: true },
      error: null,
    });
    const { result } = renderHook(() => useRegisterVoiceConsent(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ telefone: '+5511999990000' });
    });

    expect(sucesso).toHaveBeenCalledWith(expect.stringMatching(/já estava registrado/i));
    expect(erro).not.toHaveBeenCalled();
  });

  it('revoga e relata quantos registros foram carimbados', async () => {
    rpc.mockResolvedValue({ data: { revogados: 3, consentido: false }, error: null });
    const { result } = renderHook(() => useRevokeVoiceConsent(), { wrapper });

    await act(async () => {
      const r = await result.current.mutateAsync('+5511999990000');
      expect(r).toEqual({ revogados: 3, consentido: false });
    });

    expect(rpc).toHaveBeenCalledWith('revoke_voice_recording_consent', {
      p_phone: '+5511999990000',
    });
    expect(sucesso).toHaveBeenCalledWith(expect.stringMatching(/revogado/i));
  });

  it('não inventa número quando o jsonb volta fora do formato', async () => {
    rpc.mockResolvedValue({ data: 'não é objeto', error: null });
    const { result } = renderHook(() => useRevokeVoiceConsent(), { wrapper });

    await act(async () => {
      const r = await result.current.mutateAsync('+5511999990000');
      expect(r).toEqual({ revogados: 0, consentido: false });
    });
    expect(sucesso).toHaveBeenCalledWith(
      expect.stringMatching(/nenhum consentimento ativo/i)
    );
  });
});
