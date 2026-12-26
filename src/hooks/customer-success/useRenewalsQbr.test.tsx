import { createElement, type ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  proximaQbr,
  useDeleteQbr,
  useDeleteRenewal,
  useQbrSchedules,
  useRenewals,
  useSaveQbr,
  useSaveRenewal,
  type RenewalInput,
} from './useRenewalsQbr';

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    success: (m: string) => toastSuccess(m),
    error: (m: string) => toastError(m),
  },
}));

interface Chamada {
  tabela: string;
  op: string;
  payload?: unknown;
  filtro: Record<string, unknown>;
}
const chamadas: Chamada[] = [];
let resposta: { data: unknown; error: unknown } = { data: [], error: null };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      const chamada: Chamada = { tabela, op: 'select', filtro: {} };
      const escrita = (op: string) => (payload?: unknown) => {
        chamada.op = op;
        chamada.payload = payload;
        chamadas.push(chamada);
        return query;
      };
      const query = {
        insert: escrita('insert'),
        update: escrita('update'),
        delete: escrita('delete'),
        select: () => query,
        order: () => query,
        limit: () => query,
        eq: (coluna: string, valor: unknown) => {
          chamada.filtro[coluna] = valor;
          return query;
        },
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve(resposta).then(resolve),
      };
      return query;
    },
  },
}));

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client }, children);

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  chamadas.length = 0;
  resposta = { data: [{ id: 'x' }], error: null };
  toastSuccess.mockClear();
  toastError.mockClear();
});

const RENOVACAO: RenewalInput = {
  account_id: 'a1',
  contract_value: 1500,
  renewal_date: '2027-03-01',
  notice_period_days: 30,
  auto_renew: false,
  status: 'upcoming',
  owner_salesperson_id: null,
  notes: null,
};

describe('proximaQbr', () => {
  it('usa os mesmos intervalos do schedule_next_qbrs', () => {
    expect(proximaQbr('2027-01-01', 'monthly')).toBe('2027-01-31');
    expect(proximaQbr('2027-01-01', 'quarterly')).toBe('2027-04-01');
    expect(proximaQbr('2027-01-01', 'biannual')).toBe('2027-06-30');
    expect(proximaQbr('2027-01-01', 'annual')).toBe('2028-01-01');
  });
});

describe('leitura', () => {
  it('lê renovações e agendas', async () => {
    const renovacoes = renderHook(() => useRenewals(), { wrapper });
    const agendas = renderHook(() => useQbrSchedules(), { wrapper });

    await waitFor(() => expect(renovacoes.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(agendas.result.current.isSuccess).toBe(true));
  });

  it('expõe o erro da consulta', async () => {
    resposta = { data: null, error: { message: 'falhou' } };
    const { result } = renderHook(() => useRenewals(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('escrita', () => {
  it('cadastra a renovação e invalida a lista e o CS 360', async () => {
    const invalidar = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useSaveRenewal(), { wrapper });
    await result.current.mutateAsync({ input: RENOVACAO });

    expect(chamadas[0]).toMatchObject({
      tabela: 'renewals',
      op: 'insert',
      payload: RENOVACAO,
    });
    expect(invalidar).toHaveBeenCalledWith({ queryKey: ['cs-renewals'] });
    expect(invalidar).toHaveBeenCalledWith({ queryKey: ['customer-success-360'] });
    expect(toastSuccess).toHaveBeenCalledWith('Renovação cadastrada.');
  });

  it('edita e exclui pelo id', async () => {
    const salvar = renderHook(() => useSaveRenewal(), { wrapper });
    const excluir = renderHook(() => useDeleteRenewal(), { wrapper });
    await salvar.result.current.mutateAsync({ id: 'r1', input: RENOVACAO });
    await excluir.result.current.mutateAsync('r1');

    expect(chamadas.map(c => [c.op, c.filtro.id])).toEqual([
      ['update', 'r1'],
      ['delete', 'r1'],
    ]);
  });

  it('grava e exclui a agenda de QBR em qbr_schedule', async () => {
    const salvar = renderHook(() => useSaveQbr(), { wrapper });
    const excluir = renderHook(() => useDeleteQbr(), { wrapper });
    await salvar.result.current.mutateAsync({
      input: {
        account_id: 'a1',
        frequency: 'quarterly',
        last_qbr_at: '2027-01-01',
        next_qbr_at: '2027-04-01',
        owner_salesperson_id: null,
        auto_generate: true,
        is_active: true,
      },
    });
    await excluir.result.current.mutateAsync('q1');

    expect(chamadas.map(c => [c.tabela, c.op])).toEqual([
      ['qbr_schedule', 'insert'],
      ['qbr_schedule', 'delete'],
    ]);
  });

  it('não dá sucesso quando a RLS filtra a linha e nada é excluído', async () => {
    resposta = { data: [], error: null };
    const { result } = renderHook(() => useDeleteRenewal(), { wrapper });

    await expect(result.current.mutateAsync('r1')).rejects.toThrow(/permissão/);
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it('traduz o erro de RLS no cadastro', async () => {
    resposta = {
      data: null,
      error: { message: 'new row violates row-level security policy' },
    };
    const { result } = renderHook(() => useSaveRenewal(), { wrapper });

    await expect(result.current.mutateAsync({ input: RENOVACAO })).rejects.toBeTruthy();
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        'Só admin ou gestor pode mexer em renovações e QBRs.'
      )
    );
  });
});
