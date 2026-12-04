import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const insert = vi.fn();
const remover = vi.fn();
const select = vi.fn();
const sucesso = vi.fn();
const erro = vi.fn();

type Retorno = {
  data: { id: string }[] | null;
  error: { code?: string; message: string } | null;
};

let retorno: Retorno = { data: [{ id: 'politica-1' }], error: null };

vi.mock('@/integrations/supabase/client', () => {
  const builder = () => {
    const query = {
      insert,
      delete: remover,
      eq: () => query,
      select,
    };
    insert.mockReturnValue(query);
    remover.mockReturnValue(query);
    select.mockImplementation(() => Promise.resolve(retorno));
    return query;
  };

  return { supabase: { from: () => builder() } };
});

vi.mock('sonner', () => ({
  toast: { success: sucesso, error: erro },
}));

const {
  useCreateSLAPolicy,
  useDeleteSLAPolicy,
  MENSAGEM_SEM_PERMISSAO_SLA,
  LIMITE_DE_VIOLACOES_LISTADAS,
} = await import('./useSLATracking');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client }, children);
}

describe('cadastro de política de SLA', () => {
  beforeEach(() => {
    insert.mockClear();
    remover.mockClear();
    select.mockClear();
    sucesso.mockClear();
    erro.mockClear();
    retorno = { data: [{ id: 'politica-1' }], error: null };
  });

  it('grava a política com as horas e o estágio escolhidos', async () => {
    const { result } = renderHook(() => useCreateSLAPolicy(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        stage: 'pending',
        warning_hours: 48,
        max_hours: 72,
        is_active: true,
        description: 'Negócio em aberto sem avanço',
      });
    });

    expect(insert).toHaveBeenCalledWith({
      stage: 'pending',
      warning_hours: 48,
      max_hours: 72,
      is_active: true,
      description: 'Negócio em aberto sem avanço',
    });
    // `.select('id')` é o que permite detectar a RLS, que filtra linha em vez
    // de devolver erro.
    expect(select).toHaveBeenCalledWith('id');
  });

  it('acusa falta de permissão quando a RLS devolve zero linha sem erro', async () => {
    retorno = { data: [], error: null };
    const { result } = renderHook(() => useCreateSLAPolicy(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          stage: 'lead',
          warning_hours: 48,
          max_hours: 72,
          is_active: true,
        })
      ).rejects.toThrow(MENSAGEM_SEM_PERMISSAO_SLA);
    });

    expect(sucesso).not.toHaveBeenCalled();
  });

  it('traduz a violação de unicidade de estágio em mensagem legível', async () => {
    retorno = {
      data: null,
      error: {
        code: '23505',
        message:
          'duplicate key value violates unique constraint "sla_policies_stage_key"',
      },
    };
    const { result } = renderHook(() => useCreateSLAPolicy(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          stage: 'lead',
          warning_hours: 48,
          max_hours: 72,
          is_active: true,
        })
      ).rejects.toThrow('Já existe política para esse estágio');
    });
  });

  it('remove a política e acusa falta de permissão quando nada é removido', async () => {
    const { result } = renderHook(() => useDeleteSLAPolicy(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync('politica-1');
    });
    expect(remover).toHaveBeenCalled();
    expect(select).toHaveBeenCalledWith('id');

    retorno = { data: [], error: null };
    await act(async () => {
      await expect(result.current.mutateAsync('politica-1')).rejects.toThrow(
        MENSAGEM_SEM_PERMISSAO_SLA
      );
    });
  });

  it('expõe o teto de violações listadas para a tela poder avisar do corte', () => {
    expect(LIMITE_DE_VIOLACOES_LISTADAS).toBeGreaterThan(100);
  });
});
