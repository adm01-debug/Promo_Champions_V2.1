import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allowConsoleError } from '@/test/consoleGuard';

/**
 * 20261230120400 revogou o DELETE de cadence_steps sem criar o arquivamento do
 * passo: o botão da etapa voltava 42501. Estes testes fixam o substituto —
 * a RPC arquivar_passo_cadencia — e o filtro de passo arquivado na leitura.
 */
const estado = vi.hoisted(() => ({
  rpc: vi.fn(),
  del: vi.fn(),
  filtros: [] as Array<{ metodo: string; coluna: string; valor: unknown }>,
  toast: { success: vi.fn(), error: vi.fn() },
  rpcErro: null as null | { message: string },
}));

vi.mock('sonner', () => ({ toast: estado.toast }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: (nome: string, args: unknown) => {
      estado.rpc(nome, args);
      return Promise.resolve({ data: null, error: estado.rpcErro });
    },
    from: () => ({
      delete: () => {
        estado.del();
        return { eq: () => Promise.resolve({ error: null }) };
      },
      select: () => {
        const builder = {
          is(coluna: string, valor: unknown) {
            estado.filtros.push({ metodo: 'is', coluna, valor });
            return builder;
          },
          eq(coluna: string, valor: unknown) {
            estado.filtros.push({ metodo: 'eq', coluna, valor });
            return builder;
          },
          order: () => Promise.resolve({ data: [], error: null }),
        };
        return builder;
      },
    }),
  },
}));

const { useArchiveCadenceStep } = await import('./useCadenceMutations');
const { useCadenceSteps } = await import('./useCadenceQueries');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('arquivamento de passo de cadência', () => {
  beforeEach(() => {
    estado.rpc.mockClear();
    estado.del.mockClear();
    estado.toast.success.mockClear();
    estado.toast.error.mockClear();
    estado.filtros = [];
    estado.rpcErro = null;
  });

  it('arquiva pela RPC em vez do DELETE revogado', async () => {
    const { result } = renderHook(() => useArchiveCadenceStep(), { wrapper });
    await result.current.mutateAsync({ stepId: 'passo-1', cadenceId: 'cad-1' });

    expect(estado.rpc).toHaveBeenCalledWith('arquivar_passo_cadencia', {
      _step_id: 'passo-1',
    });
    expect(estado.del).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(estado.toast.success).toHaveBeenCalledWith('Etapa arquivada!')
    );
  });

  it('avisa quando a RPC recusa o arquivamento', async () => {
    allowConsoleError('sem_permissao_para_arquivar_passo_cadencia');
    estado.rpcErro = { message: 'sem_permissao_para_arquivar_passo_cadencia' };
    const { result } = renderHook(() => useArchiveCadenceStep(), { wrapper });
    await expect(
      result.current.mutateAsync({ stepId: 'passo-1', cadenceId: 'cad-1' })
    ).rejects.toBeTruthy();

    await waitFor(() =>
      expect(estado.toast.error).toHaveBeenCalledWith('Erro ao arquivar etapa')
    );
    expect(estado.toast.success).not.toHaveBeenCalled();
  });

  it('a lista de etapas da cadência esconde passo arquivado', async () => {
    const { result } = renderHook(() => useCadenceSteps('cad-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(estado.filtros).toContainEqual({
      metodo: 'is',
      coluna: 'arquivado_em',
      valor: null,
    });
    expect(estado.filtros).toContainEqual({
      metodo: 'eq',
      coluna: 'cadence_id',
      valor: 'cad-1',
    });
  });
});
