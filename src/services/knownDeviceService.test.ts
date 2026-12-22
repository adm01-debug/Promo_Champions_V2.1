import { describe, it, expect, vi, beforeEach } from 'vitest';

const invoke = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...args: unknown[]) => invoke(...args) },
    from: vi.fn(),
  },
}));

import { knownDeviceService } from './knownDeviceService';
import { derivarImpressaoDigital } from '@/lib/security/deviceFingerprint';

describe('knownDeviceService.registrarAcessoAtual', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('manda a impressão digital, o navegador e o SO para a edge function', async () => {
    invoke.mockResolvedValue({ data: { ok: true, data: { is_new: true } }, error: null });

    await knownDeviceService.registrarAcessoAtual();

    expect(invoke).toHaveBeenCalledTimes(1);
    const [nome, opcoes] = invoke.mock.calls[0] as [
      string,
      { body: Record<string, unknown> },
    ];
    expect(nome).toBe('registrar-dispositivo-login');
    expect(opcoes.body.device_fingerprint).toBe(derivarImpressaoDigital());
    expect(typeof opcoes.body.browser).toBe('string');
    expect(typeof opcoes.body.os).toBe('string');
    // user_id/user_email saem do JWT no servidor: mandá-los daqui deixaria o
    // cliente escolher para quem vai o e-mail de alerta.
    expect(opcoes.body).not.toHaveProperty('user_id');
    expect(opcoes.body).not.toHaveProperty('user_email');
  });

  it('dispositivo desconhecido: devolve is_new true (o servidor avisou)', async () => {
    invoke.mockResolvedValue({ data: { ok: true, data: { is_new: true } }, error: null });

    await expect(knownDeviceService.registrarAcessoAtual()).resolves.toEqual({
      is_new: true,
    });
  });

  it('mesmo dispositivo de novo: is_new false, nenhum aviso', async () => {
    invoke.mockResolvedValue({
      data: { ok: true, data: { is_new: false } },
      error: null,
    });

    await expect(knownDeviceService.registrarAcessoAtual()).resolves.toEqual({
      is_new: false,
    });
  });

  it('erro da edge function não lança: devolve null e registra no console', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    invoke.mockResolvedValue({
      data: null,
      error: new Error('503 RESEND_API_KEY not configured'),
    });

    await expect(knownDeviceService.registrarAcessoAtual()).resolves.toBeNull();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('exceção de rede não lança: devolve null', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    invoke.mockRejectedValue(new Error('Failed to fetch'));

    await expect(knownDeviceService.registrarAcessoAtual()).resolves.toBeNull();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
