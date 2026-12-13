import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

// Etapa 070: venda excluída (deleted_at preenchido) não pode contar para marco
// de premiação. A avaliação é feita no cliente, então o filtro precisa estar nas
// duas consultas de `sales` — receita do mês e contagem total.

const state = vi.hoisted(() => ({
  salesFilters: [] as Array<Record<string, unknown>>,
}));

type Filter = Record<string, unknown>;

const chain = (table: string, filters: Filter) => {
  const builder: Record<string, unknown> = {};
  const self = () => builder;
  builder.select = (_cols: string, opts?: unknown) => {
    builder.__count = (opts as { count?: boolean } | undefined)?.count === true;
    return builder;
  };
  builder.eq = (col: string, value: unknown) => {
    filters[col] = value;
    return builder;
  };
  builder.is = (col: string, value: unknown) => {
    filters[`is:${col}`] = value;
    return builder;
  };
  builder.gte = (col: string, value: unknown) => {
    filters[`gte:${col}`] = value;
    return builder;
  };
  builder.or = () => builder;
  builder.order = () => builder;
  builder.limit = () => builder;
  builder.returns = () => builder;
  // O call-site usa .maybeSingle().returns<T>() no ranking, então os dois
  // precisam continuar a cadeia (thenable) e não devolver Promise direto.
  builder.maybeSingle = () => builder;
  builder.single = () => builder;
  builder.then = (resolve: (v: unknown) => unknown) => {
    if (table === 'sales') {
      state.salesFilters.push(filters);
      return Promise.resolve({
        data: builder.__count ? null : [{ amount: 100 }],
        count: builder.__count ? 2 : null,
        error: null,
      }).then(resolve);
    }
    if (table === 'competitive_ranking') {
      return Promise.resolve({ data: { rank: 3 }, error: null }).then(resolve);
    }
    if (table === 'sales_streaks') {
      return Promise.resolve({ data: { current_streak: 0 }, error: null }).then(resolve);
    }
    if (table === 'commission_bonuses') {
      return Promise.resolve({
        data: [
          {
            id: 'b1',
            name: 'Primeira venda',
            bonus_type: 'cash',
            amount: 100,
            is_active: true,
            salesperson_id: null,
            trigger_condition: { first_sale: true },
            priority: 1,
          },
        ],
        error: null,
      }).then(resolve);
    }
    return Promise.resolve({ data: null, error: null }).then(resolve);
  };
  void self;
  return builder;
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => {
      const filters: Filter = {};
      return chain(table, filters);
    },
  },
}));

const { useEligibleBonuses } = await import('./useEligibleBonuses');

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('useEligibleBonuses — exclusão lógica (etapa 070)', () => {
  it('filtra deleted_at em toda leitura de sales', async () => {
    const { result } = renderHook(() => useEligibleBonuses('sp-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(state.salesFilters).toHaveLength(2);
    for (const filters of state.salesFilters) {
      expect(filters['is:deleted_at']).toBeNull();
    }
  });
});
