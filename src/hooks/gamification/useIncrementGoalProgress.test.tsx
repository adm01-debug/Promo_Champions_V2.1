import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock('sonner', () => ({
  toast: { success: mocks.success, error: mocks.error },
}));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('avancoValido', () => {
  it('aceita só inteiro de 1 a 100', async () => {
    const { avancoValido } = await import('./useIncrementGoalProgress');
    expect(avancoValido(1)).toBe(true);
    expect(avancoValido(100)).toBe(true);
    expect(avancoValido(0)).toBe(false);
    expect(avancoValido(101)).toBe(false);
    expect(avancoValido(2.5)).toBe(false);
    expect(avancoValido(Number.NaN)).toBe(false);
  });
});

describe('mensagemDeErro', () => {
  it('traduz a recusa da guarda da RPC', async () => {
    const { mensagemDeErro } = await import('./useIncrementGoalProgress');
    expect(mensagemDeErro({ message: 'Not authorized' })).toContain(
      'suas próprias metas'
    );
  });

  it('traduz o limite de incremento', async () => {
    const { mensagemDeErro } = await import('./useIncrementGoalProgress');
    expect(mensagemDeErro({ message: 'Invalid increment (must be 1-100)' })).toContain(
      'de 1 a 100'
    );
  });

  it('cai no texto genérico sem mensagem', async () => {
    const { mensagemDeErro } = await import('./useIncrementGoalProgress');
    expect(mensagemDeErro(null)).toBe('Falha ao registrar o avanço.');
  });
});

describe('useIncrementGoalProgress', () => {
  beforeEach(() => {
    mocks.rpc.mockReset();
    mocks.success.mockReset();
    mocks.error.mockReset();
  });

  it('chama increment_goal_progress com o id e o avanço', async () => {
    mocks.rpc.mockResolvedValue({ error: null });
    const { useIncrementGoalProgress } = await import('./useIncrementGoalProgress');
    const { result } = renderHook(() => useIncrementGoalProgress(), { wrapper });
    result.current.mutate({ goalId: 'meta-1', avanco: 3 });
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalled());
    expect(mocks.rpc).toHaveBeenCalledWith('increment_goal_progress', {
      p_goal_id: 'meta-1',
      p_increment: 3,
    });
    await waitFor(() => expect(mocks.success).toHaveBeenCalled());
  });

  it('avisa o vendedor quando a meta não é dele', async () => {
    mocks.rpc.mockResolvedValue({ error: { message: 'Not authorized' } });
    const { useIncrementGoalProgress } = await import('./useIncrementGoalProgress');
    const { result } = renderHook(() => useIncrementGoalProgress(), { wrapper });
    result.current.mutate({ goalId: 'meta-2', avanco: 1 });
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
    expect(mocks.error.mock.calls[0]?.[0]).toContain('suas próprias metas');
  });
});
