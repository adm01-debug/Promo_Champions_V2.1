import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useDeletedRecords, useRestoreDeletedRecord } from './useDeletedRecords';

const DELETADOS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    deleted_at: '2026-12-01T10:00:00.000Z',
    deleted_by_email: 'gestor@promo.com',
    delete_reason: 'duplicado',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    deleted_at: '2026-12-02T10:00:00.000Z',
    deleted_by_email: null,
    delete_reason: null,
  },
];

const rpcCalls: Array<{ fn: string; args: unknown }> = [];
const filtrosNot: unknown[][] = [];
let rpcErro: { message: string } | null = null;
/** Linhas visíveis no select direto (a RLS pode esconder as apagadas). */
let linhasVisiveis: Array<Record<string, string | null>> = [];

const toastSuccess = vi.fn();
const toastInfo = vi.fn();
const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    success: (m: string) => toastSuccess(m),
    info: (m: string) => toastInfo(m),
    error: (m: string) => toastError(m),
  },
}));

vi.mock('@/integrations/supabase/client', () => {
  const builder = () => {
    let apenasAtivas = false;
    const query: Record<string, unknown> = {
      select: () => query,
      in: () => query,
      // Honra o filtro como o banco: os ids vêm todos de linhas apagadas, então
      // pedir só `deleted_at IS NULL` não devolve nenhuma.
      is: () => {
        apenasAtivas = true;
        return query;
      },
      not: (...args: unknown[]) => {
        filtrosNot.push(args);
        return query;
      },
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve({ data: apenasAtivas ? [] : linhasVisiveis, error: null }).then(
          resolve
        ),
    };
    return query;
  };
  return {
    supabase: {
      from: () => builder(),
      rpc: (fn: string, args: unknown) => {
        rpcCalls.push({ fn, args });
        if (rpcErro) return Promise.resolve({ data: null, error: rpcErro });
        if (fn === 'get_deleted_records')
          return Promise.resolve({ data: DELETADOS, error: null });
        return Promise.resolve({ data: true, error: null });
      },
      auth: {
        getUser: () => Promise.resolve({ data: { user: { id: 'user-logado' } } }),
      },
    },
  };
});

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children
  );

beforeEach(() => {
  rpcCalls.length = 0;
  filtrosNot.length = 0;
  rpcErro = null;
  linhasVisiveis = [];
  toastSuccess.mockClear();
  toastInfo.mockClear();
  toastError.mockClear();
});

describe('useDeletedRecords', () => {
  it('chama a RPC com a tabela e o limite e enriquece o rótulo quando a linha é visível', async () => {
    linhasVisiveis = [
      { id: '11111111-1111-1111-1111-111111111111', name: 'Cliente Alfa' },
    ];

    const { result } = renderHook(() => useDeletedRecords('clients'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(rpcCalls[0]).toEqual({
      fn: 'get_deleted_records',
      args: { p_table_name: 'clients', p_limit: 50 },
    });
    expect(result.current.data?.[0]?.label).toBe('Cliente Alfa');
    // Linha escondida pela RLS: rótulo fica null e a UI cai para o id.
    expect(result.current.data?.[1]?.label).toBeNull();
    expect(result.current.data?.[1]?.deleted_by_email).toBeNull();
  });

  it('usa contact_name como rótulo em atividades', async () => {
    linhasVisiveis = [
      { id: '11111111-1111-1111-1111-111111111111', contact_name: 'João da Silva' },
    ];

    const { result } = renderHook(() => useDeletedRecords('activities'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.[0]?.label).toBe('João da Silva');
    expect(filtrosNot).toEqual([['deleted_at', 'is', null]]);
  });
});

describe('useRestoreDeletedRecord', () => {
  it('manda p_user_id do usuário logado e avisa o sucesso', async () => {
    const { result } = renderHook(() => useRestoreDeletedRecord(), { wrapper });
    await result.current.mutateAsync({
      tableName: 'products',
      recordId: '33333333-3333-3333-3333-333333333333',
    });

    expect(rpcCalls[0]).toEqual({
      fn: 'restore_deleted_record',
      args: {
        p_table_name: 'products',
        p_record_id: '33333333-3333-3333-3333-333333333333',
        p_user_id: 'user-logado',
      },
    });
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Registro restaurado.')
    );
  });

  it('traduz o guard forbidden do banco', async () => {
    rpcErro = { message: 'forbidden' };
    const { result } = renderHook(() => useRestoreDeletedRecord(), { wrapper });

    await expect(
      result.current.mutateAsync({ tableName: 'teams', recordId: 'id-qualquer' })
    ).rejects.toBeTruthy();

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        'Só admin ou gestor pode restaurar registros.'
      )
    );
  });
});
