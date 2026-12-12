import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  atualizar: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('sonner', () => ({ toast: estado.toast }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      update: (p: unknown) => {
        estado.atualizar(p);
        return {
          eq: () => ({
            select: () => ({
              single: () => Promise.resolve({ data: { id: 't1' }, error: null }),
            }),
          }),
        };
      },
    }),
  },
}));

import { useCompleteCadenceTask } from './useCadenceTaskMutations';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useCompleteCadenceTask', () => {
  beforeEach(() => {
    estado.atualizar.mockClear();
    estado.toast.success.mockClear();
  });

  it('marca a tarefa como concluída e avisa', async () => {
    const { result } = renderHook(() => useCompleteCadenceTask(), { wrapper });
    await result.current.mutateAsync({ taskId: 't1' });
    expect(estado.atualizar).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'completed' })
    );
    await waitFor(() =>
      expect(estado.toast.success).toHaveBeenCalledWith('Tarefa concluída!')
    );
  });

  it('silent: quem chama assume o aviso (XP de cadência)', async () => {
    const { result } = renderHook(() => useCompleteCadenceTask(), { wrapper });
    await result.current.mutateAsync({ taskId: 't1', silent: true });
    expect(estado.atualizar).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'completed' })
    );
    // sem o segundo toast, a tela mostra "Tarefa concluída" e "+15 XP" ao
    // mesmo tempo (etapa 116)
    expect(estado.toast.success).not.toHaveBeenCalled();
  });
});
