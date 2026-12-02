import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * O que estes testes protegem
 *
 * `lead_routing_rules` só aceita escrita de admin/gestor (policy
 * "Admin/manager manage routing rules"). RLS que barra INSERT/UPDATE/DELETE
 * **não devolve erro**: devolve zero linha com `error: null`. Sem conferir a
 * linha, criar ou desligar uma regra sem permissão aparecia como sucesso na
 * tela e nada acontecia no banco — o gestor acharia que roteou e o lead
 * continuaria sem vendedor.
 */

const mocks = vi.hoisted(() => {
  const select = vi.fn();
  const eq = vi.fn(() => ({ select }));
  const insert = vi.fn(() => ({ select }));
  const update = vi.fn(() => ({ eq }));
  const del = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ insert, update, delete: del }));
  return { select, eq, insert, update, del, from };
});

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from },
}));
vi.mock('sonner', () => ({ toast }));

const {
  useCreateRoutingRule,
  useUpdateRoutingRule,
  useDeleteRoutingRule,
  useToggleRoutingRule,
} = await import('./useLeadRoutingEngine');

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return createElement(QueryClientProvider, { client }, children);
}

const entrada = {
  name: 'Leads do site',
  strategy: 'least_loaded',
  priority: 10,
};

describe('regras de roteamento — RLS não pode passar por sucesso', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client = new QueryClient({
      defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
    });
  });

  it('criar regra barrada pela RLS (0 linhas) acusa falta de permissão', async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => useCreateRoutingRule(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync(entrada)).rejects.toThrow(/sem permissão/i);
    });
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('criar regra com permissão devolve o id e avisa que já vale', async () => {
    mocks.select.mockResolvedValue({ data: [{ id: 'regra-1' }], error: null });
    const { result } = renderHook(() => useCreateRoutingRule(), { wrapper });

    await act(async () => {
      const r = await result.current.mutateAsync(entrada);
      expect(r.id).toBe('regra-1');
    });
    expect(mocks.from).toHaveBeenCalledWith('lead_routing_rules');
    expect(mocks.insert).toHaveBeenCalledWith(entrada);
    expect(toast.success).toHaveBeenCalledWith(
      expect.stringMatching(/já passam por ela/i)
    );
  });

  it('desligar regra barrada pela RLS acusa em vez de dizer "atualizada"', async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => useToggleRoutingRule(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({ id: 'regra-1', is_active: false })
      ).rejects.toThrow(/sem permissão/i);
    });
    expect(mocks.update).toHaveBeenCalledWith({ is_active: false });
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('editar regra barrada pela RLS acusa', async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => useUpdateRoutingRule(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({ id: 'regra-1', ...entrada })
      ).rejects.toThrow(/sem permissão/i);
    });
  });

  it('remover regra barrada pela RLS acusa', async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => useDeleteRoutingRule(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync('regra-1')).rejects.toThrow(
        /sem permissão/i
      );
    });
  });

  it('erro de banco de verdade continua subindo como erro', async () => {
    mocks.select.mockResolvedValue({ data: null, error: new Error('conexão caiu') });
    const { result } = renderHook(() => useCreateRoutingRule(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync(entrada)).rejects.toThrow(/conexão caiu/);
    });
  });
});
