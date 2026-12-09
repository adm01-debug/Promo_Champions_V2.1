import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  roteamento: null as null | Record<string, unknown>,
  registrar: vi.fn().mockResolvedValue(true),
  insertProspect: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('sonner', () => ({ toast: estado.toast }));
vi.mock('./abVariante', () => ({
  resolverRoteamentoAb: () => Promise.resolve(estado.roteamento),
  registrarAtribuicaoAb: estado.registrar,
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      insert: (p: unknown) => {
        estado.insertProspect(p);
        return {
          select: () => ({
            single: () => Promise.resolve({ data: { id: 'pc-1' }, error: null }),
          }),
        };
      },
    }),
  },
}));

import { useEnrollInCadence } from './useProspectCadenceMutations';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useEnrollInCadence com teste A/B', () => {
  beforeEach(() => {
    estado.roteamento = null;
    estado.registrar.mockClear();
    estado.insertProspect.mockClear();
    estado.toast.success.mockClear();
  });

  it('sem teste: inscreve na cadência escolhida e não registra atribuição', async () => {
    const { result } = renderHook(() => useEnrollInCadence(), { wrapper });
    await result.current.mutateAsync({ sale_id: 's1', cadence_id: 'cad-a' });
    expect(estado.insertProspect).toHaveBeenCalledWith(
      expect.objectContaining({ sale_id: 's1', cadence_id: 'cad-a' })
    );
    expect(estado.registrar).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(estado.toast.success).toHaveBeenCalledWith('Prospect inscrito na cadência!')
    );
  });

  it('com teste: inscreve na cadência da variante sorteada e registra a atribuição', async () => {
    estado.roteamento = {
      testId: 't1',
      testName: 'Curto vs longo',
      variante: 'b',
      cadenceId: 'cad-b',
    };
    const { result } = renderHook(() => useEnrollInCadence(), { wrapper });
    await result.current.mutateAsync({ sale_id: 's1', cadence_id: 'cad-a' });
    expect(estado.insertProspect).toHaveBeenCalledWith(
      expect.objectContaining({ cadence_id: 'cad-b' })
    );
    expect(estado.registrar).toHaveBeenCalledWith(estado.roteamento, 'pc-1');
    await waitFor(() =>
      expect(estado.toast.success).toHaveBeenCalledWith(
        'Prospect inscrito na variante B do teste "Curto vs longo"'
      )
    );
  });
});
