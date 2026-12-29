import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDemonstracao } from './useDemonstracao';

const rpc = vi.hoisted(() => vi.fn());
const papel = vi.hoisted(() => ({ isAdmin: true }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => papel }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

describe('useDemonstracao', () => {
  beforeEach(() => {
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
  });
});
