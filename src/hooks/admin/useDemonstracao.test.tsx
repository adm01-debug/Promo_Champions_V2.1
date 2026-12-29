import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { definirDemonstracao, donoDaDemonstracao } from '@/lib/demonstracao';
import { useDemonstracao } from './useDemonstracao';

const papel = vi.hoisted(() => ({ isAdmin: true }));
const conta = vi.hoisted(() => ({ user: { id: 'u1' } as { id: string } | null }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => conta }));
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => papel }));

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

describe('useDemonstracao', () => {
  beforeEach(() => {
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
  });
});
