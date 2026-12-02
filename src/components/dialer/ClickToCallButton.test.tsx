import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * O que este teste protege
 *
 * A gravação da chamada só é ligada pela twilio-call-twiml quando o telefone
 * tem consentimento (`has_phone_consent`). O diálogo deste botão é o ÚNICO
 * lugar do sistema que registra esse consentimento, então duas regressões
 * silenciosas seriam caras:
 *
 * 1. alguém remover o diálogo do caminho e o consentimento nunca mais ser
 *    registrado — a gravação volta a ficar desligada para sempre;
 * 2. o diálogo passar a BLOQUEAR a ligação. Ligar é o trabalho do vendedor;
 *    "Ligar sem gravar" tem de funcionar sempre.
 */

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  invoke: vi.fn(),
  from: vi.fn(),
  getUser: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: mocks.rpc,
    functions: { invoke: mocks.invoke },
    from: mocks.from,
    auth: { getUser: mocks.getUser },
  },
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'vendedor-1' } }),
}));

// Credencial da Twilio configurada: é pré-condição do botão, não o alvo aqui.
vi.mock('@/hooks/dialer/useClickToCall', async () => {
  const real = await vi.importActual<typeof import('@/hooks/dialer/useClickToCall')>(
    '@/hooks/dialer/useClickToCall'
  );
  return {
    ...real,
    useTwilioCredentialsCheck: () => ({
      data: { configured: true, from_number: '+55113333-0000' },
    }),
  };
});

const { ClickToCallButton } = await import('./ClickToCallButton');

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return createElement(
    MemoryRouter,
    null,
    createElement(QueryClientProvider, { client }, children)
  );
}

describe('ClickToCallButton — portão de consentimento de gravação', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client = new QueryClient({
      defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
    });
    // Sem sessão de chamada em andamento.
    mocks.from.mockReturnValue({
      select: () => ({
        eq: () => ({
          order: () => ({ limit: () => ({ maybeSingle: async () => ({ data: null }) }) }),
        }),
      }),
    });
    mocks.invoke.mockResolvedValue({
      data: { ok: true, call_sid: 'CA1', session_id: 'S1' },
      error: null,
    });
  });

  it('não disca direto: abre o diálogo de consentimento primeiro', async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });

    render(createElement(ClickToCallButton, { toNumber: '+5511999990000' }), { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /ligar/i }));

    await waitFor(() =>
      expect(screen.getByText(/gravar esta chamada/i)).toBeInTheDocument()
    );
    expect(mocks.invoke).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenCalledWith('has_phone_consent', {
      p_phone: '+5511999990000',
      p_purpose: 'voice_recording',
    });
  });

  it('"Ligar sem gravar" disca sem registrar consentimento', async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });

    render(
      createElement(ClickToCallButton, { toNumber: '+5511999990000', saleId: 'v1' }),
      {
        wrapper,
      }
    );
    fireEvent.click(screen.getByRole('button', { name: /^ligar$/i }));
    await waitFor(() => screen.getByText(/gravar esta chamada/i));

    fireEvent.click(screen.getByRole('button', { name: /ligar sem gravar/i }));

    await waitFor(() =>
      expect(mocks.invoke).toHaveBeenCalledWith('twilio-click-to-call', {
        body: { to_number: '+5511999990000', sale_id: 'v1', queue_item_id: undefined },
      })
    );
    expect(mocks.rpc).not.toHaveBeenCalledWith(
      'register_voice_recording_consent',
      expect.anything()
    );
  });

  it('registra o consentimento e disca quando o vendedor confirma', async () => {
    mocks.rpc.mockImplementation((fn: string) =>
      Promise.resolve(
        fn === 'has_phone_consent'
          ? { data: false, error: null }
          : { data: { clientes: 1, novos: 1, consentido: true }, error: null }
      )
    );

    render(createElement(ClickToCallButton, { toNumber: '+5511999990000' }), { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /^ligar$/i }));
    // O título aparece antes da consulta responder; o checkbox só existe
    // depois de a leitura confirmar que NÃO há consentimento.
    await waitFor(() => expect(screen.getByRole('checkbox')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(
      screen.getByRole('button', { name: /registrar consentimento e ligar/i })
    );

    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenCalledWith('register_voice_recording_consent', {
        p_phone: '+5511999990000',
        p_evidence: undefined,
      })
    );
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalled());
  });

  it('telefone já consentido não pede consentimento de novo', async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: null });

    render(createElement(ClickToCallButton, { toNumber: '+5511999990000' }), { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /^ligar$/i }));

    await waitFor(() =>
      expect(screen.getByText(/já tem consentimento ativo/i)).toBeInTheDocument()
    );
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ligar e gravar/i })).toBeInTheDocument();
  });
});
