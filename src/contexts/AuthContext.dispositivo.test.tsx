import { render, screen, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

/**
 * Prova do caminho do aviso de login em aparelho novo dentro do AuthContext:
 * dispara uma vez só no SIGNED_IN, não dispara em renovação de token, e uma
 * falha no registro não derruba a sessão.
 */

type Ouvinte = (event: AuthChangeEvent, session: Session | null) => void;
let ouvinte: Ouvinte = () => {};

const registrarAcessoAtual = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(() => Promise.resolve({ data: { session: null } })),
      onAuthStateChange: (cb: Ouvinte) => {
        ouvinte = cb;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: () => Promise.resolve({ data: null, error: null }) }),
      }),
    }),
  },
}));

vi.mock('@/hooks/useIdleTimeout', () => ({
  useIdleTimeout: () => ({ showWarning: false, stayActive: vi.fn() }),
}));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/hooks/useSecurityMonitoring', () => ({
  useCheckIPStatus: () => ({ checarCliente: vi.fn(async () => ({ bloqueado: false })) }),
}));
vi.mock('@/services/knownDeviceService', () => ({
  knownDeviceService: {
    registrarAcessoAtual: (...args: unknown[]) => registrarAcessoAtual(...args),
  },
}));

import { AuthProvider, useAuth } from './AuthContext';

/** Sessão mínima: o provider só lê `session.user`. */
const sessaoDe = (id: string) =>
  ({ user: { id, email: 'vendedor@exemplo.com' } }) as never;

function Consumidor() {
  const { user, isLoading } = useAuth();
  return (
    <div>
      <span data-testid="carregando">{String(isLoading)}</span>
      <span data-testid="usuario">{user?.id ?? 'anonimo'}</span>
    </div>
  );
}

async function montar() {
  render(
    <AuthProvider>
      <Consumidor />
    </AuthProvider>
  );
  await waitFor(() =>
    expect(screen.getByTestId('carregando')).toHaveTextContent('false')
  );
}

describe('AuthContext — aviso de login em aparelho novo', () => {
  beforeEach(() => {
    registrarAcessoAtual.mockReset();
    registrarAcessoAtual.mockResolvedValue({ is_new: true });
  });

  it('login de aparelho desconhecido registra o acesso uma vez só', async () => {
    await montar();

    await act(async () => {
      ouvinte('SIGNED_IN', sessaoDe('u1'));
    });

    expect(registrarAcessoAtual).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('usuario')).toHaveTextContent('u1');
  });

  it('SIGNED_IN repetido do mesmo usuário não registra de novo (nem manda 2º e-mail)', async () => {
    await montar();

    await act(async () => {
      ouvinte('SIGNED_IN', sessaoDe('u1'));
    });
    await act(async () => {
      ouvinte('SIGNED_IN', sessaoDe('u1'));
    });

    expect(registrarAcessoAtual).toHaveBeenCalledTimes(1);
  });

  it('renovação de token e sessão inicial não contam como acesso novo', async () => {
    await montar();

    await act(async () => {
      ouvinte('INITIAL_SESSION', sessaoDe('u1'));
      ouvinte('TOKEN_REFRESHED', sessaoDe('u1'));
      ouvinte('USER_UPDATED', sessaoDe('u1'));
    });

    expect(registrarAcessoAtual).not.toHaveBeenCalled();
  });

  it('falha no registro/aviso NÃO derruba o login', async () => {
    // O serviço não lança por contrato; este teste garante que, mesmo se
    // lançasse, a sessão continua aberta e o provider não quebra.
    registrarAcessoAtual.mockRejectedValue(new Error('edge function 503'));
    await montar();

    await act(async () => {
      ouvinte('SIGNED_IN', sessaoDe('u1'));
    });

    expect(screen.getByTestId('usuario')).toHaveTextContent('u1');
    expect(screen.getByTestId('carregando')).toHaveTextContent('false');
  });

  it('logout libera o registro para o próximo login', async () => {
    await montar();

    await act(async () => {
      ouvinte('SIGNED_IN', sessaoDe('u1'));
      ouvinte('SIGNED_OUT', null);
      ouvinte('SIGNED_IN', sessaoDe('u1'));
    });

    expect(registrarAcessoAtual).toHaveBeenCalledTimes(2);
  });
});
