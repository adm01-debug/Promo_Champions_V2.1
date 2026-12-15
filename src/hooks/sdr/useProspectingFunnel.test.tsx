import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  vendas: [] as { status: string }[],
  erro: null as { message: string } | null,
  select: vi.fn(),
  from: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      db.from(tabela);
      const b: Record<string, unknown> = {
        select: (...args: unknown[]) => {
          db.select(tabela, ...args);
          return b;
        },
        gte: () => {
          throw new Error('o funil de pipeline nao aplica janela de datas');
        },
        then: (ok: (v: unknown) => unknown) =>
          Promise.resolve({ data: db.vendas, error: db.erro }).then(ok),
      };
      return b;
    },
  },
}));

import { useProspectingFunnel as funilCanonico } from './useProspectingFunnel';
import { useProspectingFunnel as funilReexportado } from '@/hooks/useSDRMetrics';
import { usePlaybooks as playbooksCanonico } from '@/hooks/playbooks/usePlaybookQueries';
import { usePlaybooks as playbooksEnablement } from '@/hooks/sales/useSalesEnablement';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

describe('etapa 134 — um recorte por indicador', () => {
  it('as duas portas do funil sao a mesma funcao', () => {
    expect(funilReexportado).toBe(funilCanonico);
  });

  it('as duas portas de usePlaybooks sao a mesma funcao', () => {
    expect(playbooksEnablement).toBe(playbooksCanonico);
  });

  it('o funil conta o pipeline inteiro, sem janela de datas', async () => {
    db.vendas = [
      { status: 'lead' },
      { status: 'lead' },
      { status: 'proposal' },
      { status: 'completed' },
    ];
    const { result } = renderHook(() => funilCanonico(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(db.select).toHaveBeenCalledWith('sales', 'status');
    const leads = result.current.data?.find(s => s.stage === 'Leads');
    expect(leads?.count).toBe(2);
    expect(leads?.percentage).toBe(50);
  });

  it('falha de leitura vira erro, nao funil zerado', async () => {
    db.erro = { message: 'permission denied' };
    const { result } = renderHook(() => funilCanonico(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });
});
