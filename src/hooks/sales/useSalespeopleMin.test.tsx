import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const filtros: unknown[][] = [];

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      filtros.push(['from', tabela]);
      const consulta = {
        select: (colunas: string) => (filtros.push(['select', colunas]), consulta),
        eq: (c: string, v: unknown) => (filtros.push(['eq', c, v]), consulta),
        not: (c: string, op: string, v: unknown) => (
          filtros.push(['not', c, op, v]),
          consulta
        ),
        order: () =>
          Promise.resolve({
            data: [{ auth_user_id: 'login-ana', name: 'Ana' }],
            error: null,
          }),
      };
      return consulta;
    },
  },
}));

const { useSalespeopleMin } = await import('@/hooks/sales/useSalespeopleMin');

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

describe('useSalespeopleMin com idDeLogin — identificação do vendedor', () => {
  it('entrega o ID de login, que é o que o painel do vendedor procura', async () => {
    const { result } = renderHook(() => useSalespeopleMin({ idDeLogin: true }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual([{ id: 'login-ana', name: 'Ana' }]);
    expect(filtros).toContainEqual(['from', 'salespeople']);
    expect(filtros).toContainEqual(['not', 'auth_user_id', 'is', null]);
  });
});
