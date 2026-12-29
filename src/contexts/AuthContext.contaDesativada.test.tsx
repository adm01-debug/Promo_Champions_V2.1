import { render, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { allowConsoleError } from '@/test/consoleGuard';

type Ouvinte = (event: AuthChangeEvent, session: Session | null) => void;
let ouvinte: Ouvinte = () => {};
const m = vi.hoisted(() => ({
  signOut: vi.fn(() => Promise.resolve({ error: null })),
  toast: vi.fn(),
  resposta: { data: null as unknown, error: null as unknown },
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null } }),
      onAuthStateChange: (cb: Ouvinte) => {
        ouvinte = cb;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
      signOut: m.signOut,
    },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve(m.resposta) }) }),
    }),
  },
}));
vi.mock('@/hooks/useIdleTimeout', () => ({
  useIdleTimeout: () => ({ showWarning: false, stayActive: vi.fn() }),
}));
vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: m.toast }),
  toast: m.toast,
}));
vi.mock('@/hooks/useSecurityMonitoring', () => ({
  useCheckIPStatus: () => ({ checarCliente: vi.fn() }),
}));
vi.mock('@/services/knownDeviceService', () => ({
  knownDeviceService: { registrarAcessoAtual: vi.fn() },
}));

import { AuthProvider } from './AuthContext';

const entra = async () => {
  render(<AuthProvider>ok</AuthProvider>);
  await act(async () => {
    ouvinte('SIGNED_IN', { user: { id: 'u1' } } as never);
  });
};

describe('conta desativada', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sai do sistema e diz com quem falar', async () => {
    m.resposta = { data: null, error: { code: 'PT403', message: '[CONTA_DESATIVADA]' } };
    await entra();
    await waitFor(() => expect(m.signOut).toHaveBeenCalledTimes(1));
    expect(m.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Conta desativada' })
    );
  });

  it('outra falha na consulta não derruba a sessão', async () => {
    allowConsoleError('Error fetching salesperson profile');
    m.resposta = { data: null, error: { code: '57014', message: 'timeout' } };
    await entra();
    expect(m.signOut).not.toHaveBeenCalled();
    expect(m.toast).not.toHaveBeenCalled();
  });
});
