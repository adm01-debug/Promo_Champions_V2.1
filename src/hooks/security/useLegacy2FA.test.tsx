import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  tables: {} as Record<string, { data: unknown; error: unknown; count?: number }>,
  selects: [] as Array<{ table: string; cols: string }>,
  updates: [] as Array<{ table: string; valores: Record<string, unknown> }>,
  rpc: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('sonner', () => ({ toast: mocks.toast }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: mocks.rpc,
    from: (table: string) => {
      const q: Record<string, unknown> = {};
      const chain = () => q;
      Object.assign(q, {
        select: (cols: string) => {
          mocks.selects.push({ table, cols });
          return q;
        },
        update: (valores: Record<string, unknown>) => {
          mocks.updates.push({ table, valores });
          return q;
        },
        eq: chain,
        order: chain,
        limit: chain,
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve(mocks.tables[table] ?? { data: [], error: null }).then(resolve),
      });
      return q;
    },
  },
}));

import { useDesativarLegacy2FA, useLegacy2FA } from './useLegacy2FA';

function envoltorio() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

beforeEach(() => {
  mocks.tables = {};
  mocks.selects = [];
  mocks.updates = [];
  mocks.rpc.mockReset();
  mocks.toast.success.mockReset();
  mocks.toast.error.mockReset();
});

describe('useLegacy2FA', () => {
  it('resume o estado sem tocar em segredo nem em códigos', async () => {
    mocks.tables.user_2fa = {
      data: [
        { id: 'l1', enabled: true, created_at: '2026-01-05T00:00:00Z', updated_at: null },
      ],
      error: null,
    };
    mocks.tables.user_2fa_backup_codes = { data: null, error: null, count: 4 };
    mocks.rpc.mockResolvedValue({ data: 2, error: null });
    const { result } = renderHook(() => useLegacy2FA('u1'), { wrapper: envoltorio() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({
      existe: true,
      ativo: true,
      codigosDisponiveis: 4,
      falhasRecentes: 2,
    });
    expect(mocks.rpc).toHaveBeenCalledWith('check_2fa_failed_attempts', {
      p_user_id: 'u1',
    });
    for (const s of mocks.selects) {
      expect(s.cols).not.toMatch(/secret|backup_codes|\bcode\b|\*/);
    }
  });

  it('sem registro legado devolve existe=false', async () => {
    mocks.tables.user_2fa = { data: [], error: null };
    mocks.tables.user_2fa_backup_codes = { data: null, error: null, count: 0 };
    mocks.rpc.mockResolvedValue({ data: 0, error: null });
    const { result } = renderHook(() => useLegacy2FA('u1'), { wrapper: envoltorio() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.existe).toBe(false);
    expect(result.current.data?.ativo).toBe(false);
  });

  it('falha só do contador de falhas não derruba o resumo', async () => {
    mocks.tables.user_2fa = { data: [], error: null };
    mocks.tables.user_2fa_backup_codes = { data: null, error: null, count: 0 };
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('x') });
    const { result } = renderHook(() => useLegacy2FA('u1'), { wrapper: envoltorio() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.falhasRecentes).toBeNull();
  });

  it('erro de leitura vira erro da consulta', async () => {
    mocks.tables.user_2fa = { data: null, error: new Error('rls') };
    mocks.rpc.mockResolvedValue({ data: 0, error: null });
    const { result } = renderHook(() => useLegacy2FA('u1'), { wrapper: envoltorio() });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useDesativarLegacy2FA', () => {
  it('desliga o legado e invalida os códigos, sem apagar nada', async () => {
    const { result } = renderHook(() => useDesativarLegacy2FA('u1'), {
      wrapper: envoltorio(),
    });
    await act(async () => {
      await result.current.mutateAsync();
    });
    expect(mocks.updates[0]).toEqual({ table: 'user_2fa', valores: { enabled: false } });
    expect(mocks.updates[1]!.table).toBe('user_2fa_backup_codes');
    expect(mocks.updates[1]!.valores).toMatchObject({ used: true });
    expect(mocks.toast.success).toHaveBeenCalled();
  });

  it('avisa quando a RLS ou a rede recusa', async () => {
    mocks.tables.user_2fa = { data: null, error: new Error('rls') };
    const { result } = renderHook(() => useDesativarLegacy2FA('u1'), {
      wrapper: envoltorio(),
    });
    await act(async () => {
      await result.current.mutateAsync().catch(() => {});
    });
    expect(mocks.toast.error).toHaveBeenCalled();
    expect(mocks.updates).toHaveLength(1);
  });
});
