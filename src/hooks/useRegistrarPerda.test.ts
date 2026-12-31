import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * O que estes testes protegem
 *
 * A RLS do Postgres **filtra linhas, não devolve erro**: um UPDATE que a policy
 * barra volta com `error: null` e zero linhas. As policies de UPDATE em `sales`
 * liberam admin/gestor e o vendedor dono da venda, então um vendedor tentando
 * registrar a perda de uma venda de outro cai nesse caso — e sem conferir a
 * linha a tela diria "motivo registrado" sem ter gravado nada, deixando a
 * análise de win/loss vazia do mesmo jeito.
 *
 * Também protegem a validação: gravar `loss_reason` fora do vocabulário quebra
 * o agrupamento da matriz de motivos.
 */

/** Primeiro argumento do primeiro `update`. O mock e tipado, entao nao precisa de cast. */
function primeiroUpdate(): Record<string, unknown> {
  const chamada = mocks.update.mock.calls[0];
  if (!chamada) throw new Error('update nao foi chamado');
  return chamada[0];
}

const mocks = vi.hoisted(() => {
  const select = vi.fn();
  const eq = vi.fn(() => ({ select }));
  const update = vi.fn((_payload: Record<string, unknown>) => ({ eq }));
  const maybeSingle = vi.fn(async () => ({
    data: { notes: null as string | null },
    error: null,
  }));
  const leitura = vi.fn(() => ({ eq: () => ({ maybeSingle }) }));
  const from = vi.fn(() => ({ update, select: leitura }));
  return { select, eq, update, from, maybeSingle };
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: mocks.from },
}));

const { useRegistrarPerda, CHAVES_QUE_LEEM_DESFECHO } =
  await import('./useRegistrarPerda');

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return createElement(QueryClientProvider, { client }, children);
}

beforeEach(() => {
  vi.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

describe('useRegistrarPerda', () => {
  it('grava motivo, concorrente e nota, e confirma a linha', async () => {
    mocks.select.mockResolvedValue({ data: [{ id: 'venda-1' }], error: null });
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        dealId: 'venda-1',
        motivo: 'Valor',
        concorrente: 'Alfa',
      });
    });

    expect(mocks.from).toHaveBeenCalledWith('sales');
    const enviado = primeiroUpdate();
    expect(enviado.loss_reason).toBe('Valor');
    expect(enviado.competitor_name).toBe('Alfa');
    expect(String(enviado.notes).length).toBeGreaterThanOrEqual(10);
    expect(mocks.eq).toHaveBeenCalledWith('id', 'venda-1');
    expect(mocks.select).toHaveBeenCalledWith('id');
  });

  it('mantém a observação que a venda já tinha', async () => {
    mocks.maybeSingle.mockResolvedValueOnce({
      data: { notes: 'Cliente pediu retorno em março' },
      error: null,
    });
    mocks.select.mockResolvedValue({ data: [{ id: 'venda-1' }], error: null });
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ dealId: 'venda-1', motivo: 'Valor' });
    });

    expect(String(primeiroUpdate().notes)).toMatch(
      /^Cliente pediu retorno em março\n\nPerda registrada/
    );
  });

  it('zero linha com error null vira SEM_PERMISSAO', async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await expect(
      act(async () => {
        await result.current.mutateAsync({ dealId: 'venda-de-outro', motivo: 'Valor' });
      })
    ).rejects.toThrow('SEM_PERMISSAO');
  });

  it('data null com error null tambem vira SEM_PERMISSAO', async () => {
    mocks.select.mockResolvedValue({ data: null, error: null });
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await expect(
      act(async () => {
        await result.current.mutateAsync({ dealId: 'venda-1', motivo: 'Valor' });
      })
    ).rejects.toThrow('SEM_PERMISSAO');
  });

  it('motivo fora do vocabulario nao chega ao banco', async () => {
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await expect(
      act(async () => {
        await result.current.mutateAsync({ dealId: 'venda-1', motivo: 'caro demais' });
      })
    ).rejects.toThrow(/REGISTRO_INVALIDO/);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it('motivo da lista antiga (sem par na lista do dono) nao chega ao banco', async () => {
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await expect(
      act(async () => {
        await result.current.mutateAsync({ dealId: 'venda-1', motivo: 'Concorrência' });
      })
    ).rejects.toThrow(/REGISTRO_INVALIDO/);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it('erro do banco sobe como erro, nao como sucesso', async () => {
    mocks.select.mockResolvedValue({ data: null, error: { message: 'boom' } });
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await expect(
      act(async () => {
        await result.current.mutateAsync({ dealId: 'venda-1', motivo: 'Valor' });
      })
    ).rejects.toMatchObject({ message: 'boom' });
  });

  it('invalida as telas que leem deal_outcomes', async () => {
    // O gatilho trg_registra_desfecho_da_venda corrige o motivo da linha de
    // desfecho nesta mesma gravacao: sem invalidar, a tela mostra o motivo
    // antigo ("Nao informado") ate um F5.
    mocks.select.mockResolvedValue({ data: [{ id: 'venda-1' }], error: null });
    const invalidar = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ dealId: 'venda-1', motivo: 'Valor' });
    });

    const chavesInvalidadas = invalidar.mock.calls.map(([arg]) =>
      String((arg as { queryKey: unknown[] }).queryKey[0])
    );
    for (const chave of CHAVES_QUE_LEEM_DESFECHO) {
      expect(chavesInvalidadas).toContain(chave);
    }
    expect(chavesInvalidadas).toContain('win-loss-analysis');
  });

  it('nao invalida nada quando a RLS barra a gravacao', async () => {
    mocks.select.mockResolvedValue({ data: [], error: null });
    const invalidar = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await expect(
      act(async () => {
        await result.current.mutateAsync({ dealId: 'venda-de-outro', motivo: 'Valor' });
      })
    ).rejects.toThrow('SEM_PERMISSAO');
    expect(invalidar).not.toHaveBeenCalled();
  });

  it('nota existente nao e sobrescrita', async () => {
    mocks.select.mockResolvedValue({ data: [{ id: 'venda-1' }], error: null });
    const { result } = renderHook(() => useRegistrarPerda(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        dealId: 'venda-1',
        motivo: 'Valor',
        notesAtuais: 'Cliente pediu desconto em outubro.',
      });
    });

    const enviado = primeiroUpdate();
    expect(String(enviado.notes)).toContain('Cliente pediu desconto em outubro.');
    expect(String(enviado.notes)).toContain('motivo: Valor');
  });
});
