import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
<<<<<<< HEAD
import { definirDemonstracao, donoDaDemonstracao } from '@/lib/demonstracao';
import { useDemonstracao } from './useDemonstracao';

const papel = vi.hoisted(() => ({ isAdmin: true }));
const conta = vi.hoisted(() => ({ user: { id: 'u1' } as { id: string } | null }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => conta }));
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => papel }));
=======
import { useDemonstracao } from './useDemonstracao';

const rpc = vi.hoisted(() => vi.fn());
const papel = vi.hoisted(() => ({ isAdmin: true }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => papel }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

describe('useDemonstracao', () => {
  beforeEach(() => {
<<<<<<< HEAD
    client = new QueryClient();
    papel.isAdmin = true;
    conta.user = { id: 'u1' };
    definirDemonstracao(null);
  });

  it('liga e desliga, e joga fora o que foi lido no estado anterior', async () => {
    client.setQueryData(['vendas'], [1]);
    const { result } = renderHook(() => useDemonstracao(), { wrapper });
    expect(result.current.ligada).toBe(false);
    await act(() => result.current.definir(true));
    expect(result.current.ligada).toBe(true);
    expect(client.getQueryData(['vendas'])).toBeUndefined();
    await act(() => result.current.definir(false));
    expect(result.current.ligada).toBe(false);
  });

  it('quem não é administrador não liga', async () => {
    papel.isAdmin = false;
    const { result } = renderHook(() => useDemonstracao(), { wrapper });
    await act(() => result.current.definir(true));
    expect(result.current).toMatchObject({ podeLigar: false, ligada: false });
    expect(donoDaDemonstracao()).toBeNull();
  });

  it('outra pessoa na mesma aba não herda a chave', async () => {
    definirDemonstracao('u1');
    conta.user = { id: 'u2' };
    const { result } = renderHook(() => useDemonstracao(), { wrapper });
    expect(result.current.ligada).toBe(false);
    await waitFor(() => expect(donoDaDemonstracao()).toBeNull());
=======
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    papel.isAdmin = true;
    rpc.mockReset();
  });

  it('liga no banco, acende o selo e relê o que já estava na tela', async () => {
    rpc.mockImplementation((nome: string) =>
      Promise.resolve({ data: nome === 'demonstracao_definir', error: null })
    );
    client.setQueryData(['vendas'], [1]);
    const { result } = renderHook(() => useDemonstracao(), { wrapper });
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('ve_demonstracao'));
    expect(result.current.ligada).toBe(false);

    await act(() => result.current.definir.mutateAsync(true));

    expect(rpc).toHaveBeenCalledWith('demonstracao_definir', { p_ligada: true });
    await waitFor(() => expect(result.current.ligada).toBe(true));
    expect(client.getQueryState(['vendas'])?.isInvalidated).toBe(true);
  });

  it('quem não é administrador nem pergunta ao banco', () => {
    papel.isAdmin = false;
    const { result } = renderHook(() => useDemonstracao(), { wrapper });
    expect(result.current).toMatchObject({ podeLigar: false, ligada: false });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('falha ao ligar não acende o selo', async () => {
    rpc.mockImplementation((nome: string) =>
      Promise.resolve(
        nome === 'demonstracao_definir'
          ? { data: null, error: new Error('sem rede') }
          : { data: false, error: null }
      )
    );
    const { result } = renderHook(() => useDemonstracao(), { wrapper });
    await act(() => result.current.definir.mutateAsync(true).catch(() => undefined));
    expect(result.current.ligada).toBe(false);
>>>>>>> 84428092b (feat(telas): so dado real por padrao e chave mostrar demonstracao para o administrador)
  });
});
