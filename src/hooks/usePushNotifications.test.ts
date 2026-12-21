/**
 * A tela de notificações push mostrava "Ativado" sem existir inscrição push.
 * Estes testes prendem a honestidade do hook: `isSubscribed` só fica verdadeiro
 * quando `pushManager.subscribe` entregou uma inscrição e o backend a gravou.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allowConsoleError } from '@/test/consoleGuard';

const invoke = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...args: unknown[]) => invoke(...args) },
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'vendedor-1', email: 'v@example.com' } }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: (...a: unknown[]) => toastSuccess(...a),
    error: (...a: unknown[]) => toastError(...a),
  },
}));

import { usePushNotifications } from './usePushNotifications';

/** Chave VAPID fictícia, em base64url, só para o teste. */
const CHAVE_VAPID_FALSA = 'QUJDRA';

const subscribeDoPushManager = vi.fn();
const getSubscriptionDoPushManager = vi.fn();

/** Registro de service worker suficiente para o hook: só o pushManager importa. */
function registrationFalsa() {
  return {
    scope: 'https://app.test/push/',
    pushManager: {
      subscribe: (...args: unknown[]) => subscribeDoPushManager(...args),
      getSubscription: (...args: unknown[]) => getSubscriptionDoPushManager(...args),
    },
  };
}

function prepararAmbiente(permission: NotificationPermission = 'granted') {
  const NotificationFalsa = Object.assign(vi.fn(), {
    permission,
    requestPermission: vi.fn(async () => permission),
  });
  vi.stubGlobal('Notification', NotificationFalsa);
  vi.stubGlobal('PushManager', class PushManagerFalso {});

  const registration = registrationFalsa();
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      register: vi.fn(async () => registration),
      getRegistration: vi.fn(async (escopo?: string) =>
        escopo === '/push/' ? registration : undefined
      ),
      ready: Promise.resolve(registration),
    },
  });
  return registration;
}

/** Espera o efeito de montagem terminar para não medir o estado de carregamento. */
async function montarHook() {
  const resultado = renderHook(() => usePushNotifications());
  await waitFor(() => expect(resultado.result.current.isLoading).toBe(false));
  return resultado;
}

describe('usePushNotifications.subscribe', () => {
  beforeEach(() => {
    invoke.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
    subscribeDoPushManager.mockReset();
    getSubscriptionDoPushManager.mockReset();
    getSubscriptionDoPushManager.mockResolvedValue(null);
    vi.unstubAllGlobals();
  });

  it('sem chave VAPID no servidor: falha explícita, nada de "Ativado"', async () => {
    prepararAmbiente('granted');
    invoke.mockResolvedValue({ data: { vapidPublicKey: null }, error: null });

    const { result } = await montarHook();

    let retorno: boolean | undefined;
    await act(async () => {
      retorno = await result.current.subscribe();
    });

    expect(retorno).toBe(false);
    expect(result.current.isSubscribed).toBe(false);
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      'Push indisponível: a chave VAPID não está configurada no servidor'
    );
    expect(subscribeDoPushManager).not.toHaveBeenCalled();
  });

  it('pushManager.subscribe que lança: erro ao usuário e isSubscribed falso', async () => {
    allowConsoleError('Push subscription failed');
    prepararAmbiente('granted');
    invoke.mockResolvedValue({
      data: { vapidPublicKey: CHAVE_VAPID_FALSA },
      error: null,
    });
    subscribeDoPushManager.mockRejectedValue(new Error('AbortError'));

    const { result } = await montarHook();

    let retorno: boolean | undefined;
    await act(async () => {
      retorno = await result.current.subscribe();
    });

    expect(retorno).toBe(false);
    expect(result.current.isSubscribed).toBe(false);
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith('Erro ao ativar notificações push');
  });

  it('caminho feliz: inscrição criada e gravada deixa isSubscribed verdadeiro', async () => {
    prepararAmbiente('granted');
    invoke.mockImplementation((_nome: string, opcoes: { body: { action: string } }) =>
      opcoes.body.action === 'get-vapid-key'
        ? Promise.resolve({ data: { vapidPublicKey: CHAVE_VAPID_FALSA }, error: null })
        : Promise.resolve({ data: { ok: true }, error: null })
    );
    subscribeDoPushManager.mockResolvedValue({
      toJSON: () => ({ endpoint: 'https://push.test/abc', keys: {} }),
    });

    const { result } = await montarHook();

    let retorno: boolean | undefined;
    await act(async () => {
      retorno = await result.current.subscribe();
    });

    expect(retorno).toBe(true);
    expect(result.current.isSubscribed).toBe(true);
    expect(toastError).not.toHaveBeenCalled();
    expect(toastSuccess).toHaveBeenCalledWith('Notificações push ativadas!');
  });
});

describe('usePushNotifications: estado ao montar', () => {
  beforeEach(() => {
    invoke.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
    getSubscriptionDoPushManager.mockReset();
    vi.unstubAllGlobals();
  });

  it('permissão concedida sem inscrição ativa não conta como inscrito', async () => {
    prepararAmbiente('granted');
    getSubscriptionDoPushManager.mockResolvedValue(null);

    const { result } = await montarHook();

    expect(result.current.permission).toBe('granted');
    expect(result.current.isSubscribed).toBe(false);
  });

  it('inscrição ativa no navegador conta como inscrito', async () => {
    prepararAmbiente('granted');
    getSubscriptionDoPushManager.mockResolvedValue({
      endpoint: 'https://push.test/abc',
    });

    const { result } = await montarHook();

    expect(result.current.isSubscribed).toBe(true);
  });
});
