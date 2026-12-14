import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

// Etapa 094: o token do provedor nunca pode voltar para o navegador. Estes
// casos travam as duas metades da correção — a listagem não pede a coluna
// `credentials` e o cadastro grava por RPC (segredo em `_internal_secrets`).

const state = vi.hoisted(() => ({
  selects: [] as string[],
  rpcCalls: [] as Array<{ fn: string; args: Record<string, unknown> }>,
}));

const buildFrom = () => ({
  select: (columns: string) => {
    state.selects.push(columns);
    const rows = [
      {
        id: 'cred-1',
        owner_id: 'user-1',
        channel: 'whatsapp',
        provider: 'twilio',
        label: 'Principal',
        from_number: '+5511999999999',
        enabled: true,
        verified_at: null,
        created_at: '2026-12-26T00:00:00.000Z',
      },
    ];
    // A listagem termina em `order()`; `from()` devolve o builder cru do PostgREST.
    return { order: async () => ({ data: rows, error: null }) };
  },
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => buildFrom(),
    rpc: async (fn: string, args: Record<string, unknown>) => {
      state.rpcCalls.push({ fn, args });
      return { data: 'cred-nova', error: null };
    },
    auth: { getUser: async () => ({ data: { user: { id: 'user-1' } } }) },
  },
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const { useChannelCredentials, useCreateChannelCredential } = await import(
  './useChannelCredentials'
);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('useChannelCredentials (etapa 094)', () => {
  it('lista sem pedir a coluna credentials', async () => {
    const { result } = renderHook(() => useChannelCredentials(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(state.selects[0]).not.toContain('*');
    expect(state.selects[0]).not.toContain('credentials');
    expect(state.selects[0]).toContain('from_number');
  });

  it('cadastra o canal pela RPC que guarda o segredo fora do jsonb', async () => {
    const { result } = renderHook(() => useCreateChannelCredential(), { wrapper });

    const id = await result.current.mutateAsync({
      channel: 'whatsapp',
      provider: 'twilio',
      label: 'Principal',
      from_number: '+5511999999999',
      credentials: { account_sid: 'AC123', auth_token: 'SEGREDO' },
    });

    expect(id).toBe('cred-nova');
    expect(state.rpcCalls).toHaveLength(1);
    expect(state.rpcCalls[0]!.fn).toBe('create_channel_credential');
    expect(state.rpcCalls[0]!.args.p_secrets).toEqual({
      account_sid: 'AC123',
      auth_token: 'SEGREDO',
    });
  });
});
