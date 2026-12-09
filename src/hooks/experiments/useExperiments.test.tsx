import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  experimento: null as Record<string, unknown> | null,
  atribuicao: null as Record<string, unknown> | null,
  inserts: [] as unknown[],
  insertError: null as { code?: string; message: string } | null,
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-42' } }),
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => {
      const q: Record<string, unknown> = {};
      const chain = () => q;
      Object.assign(q, {
        select: chain,
        eq: chain,
        maybeSingle: () =>
          Promise.resolve({
            data: table === 'experiments' ? db.experimento : db.atribuicao,
            error: null,
          }),
        insert: (payload: unknown) => {
          db.inserts.push(payload);
          return Promise.resolve({ data: null, error: db.insertError });
        },
      });
      return q;
    },
  },
}));

import { useVarianteDoExperimento } from './useExperiments';
import { escolherVariante } from '@/lib/experiments/atribuicao';

const variantes = [
  { id: 'v1', experiment_id: 'e1', name: 'Controle', weight: 50, config: null },
  { id: 'v2', experiment_id: 'e1', name: 'Novo', weight: 50, config: null },
];

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useVarianteDoExperimento', () => {
  beforeEach(() => {
    db.experimento = { id: 'e1', is_active: true, experiment_variants: variantes };
    db.atribuicao = null;
    db.inserts = [];
    db.insertError = null;
  });

  it('atribui a variante determinística e grava a própria linha', async () => {
    const { result } = renderHook(() => useVarianteDoExperimento('e1'), { wrapper });
    await waitFor(() => expect(result.current.data).toBeTruthy());
    const esperada = escolherVariante('e1', 'user-42', [
      { id: 'v1', nome: 'Controle', peso: 50 },
      { id: 'v2', nome: 'Novo', peso: 50 },
    ]);
    expect(result.current.data?.id).toBe(esperada?.id);
    expect(db.inserts).toEqual([
      { experiment_id: 'e1', user_id: 'user-42', variant_id: esperada?.id },
    ]);
  });

  it('reaproveita a atribuição já gravada sem inserir de novo', async () => {
    db.atribuicao = { variant_id: 'v2' };
    const { result } = renderHook(() => useVarianteDoExperimento('e1'), { wrapper });
    await waitFor(() => expect(result.current.data?.id).toBe('v2'));
    expect(db.inserts).toHaveLength(0);
  });

  it('experimento inativo não atribui nada', async () => {
    db.experimento = { id: 'e1', is_active: false, experiment_variants: variantes };
    const { result } = renderHook(() => useVarianteDoExperimento('e1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
    expect(db.inserts).toHaveLength(0);
  });

  it('corrida de gravação (23505) não é erro', async () => {
    db.insertError = { code: '23505', message: 'duplicate' };
    const { result } = renderHook(() => useVarianteDoExperimento('e1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeTruthy();
  });
});
