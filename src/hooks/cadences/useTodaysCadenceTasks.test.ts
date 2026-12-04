import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getLocalISODate } from '@/utils/dateHelpers';

// Cada linha de cadence_tasks com o pai prospect_cadences embedado, como o
// PostgREST devolve. O mock abaixo aplica os filtros de verdade (inclusive os
// de coluna do embed), então o teste reprova se o hook não filtrar o status da
// cadência — era isso que deixava tarefa fantasma na lista e no contador.
type LinhaCadencia = {
  id: string;
  status: string;
  scheduled_date: string;
  priority: string | null;
  prospect_cadence: {
    status: string;
    salesperson_id: string;
    quote_id: string | null;
  } | null;
};

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  linhas: [] as unknown[],
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: mocks.from,
    auth: {
      getUser: () => Promise.resolve({ data: { user: { id: 'auth-1' } }, error: null }),
    },
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'auth-1' } }),
}));

const { useTodaysCadenceTasks } = await import('./useCadenceQueries');
const { useTodaysQuoteCadenceTasks } = await import('./useTodaysQuoteCadenceTasks');

/** Lê uma coluna da linha sem assertion de tipo (lint proíbe `as unknown as`). */
function valorDe(objeto: Record<string, unknown>, coluna: string): unknown {
  return objeto[coluna];
}

/** Builder que imita o PostgREST sobre `mocks.linhas`. */
function construtorCadenceTasks() {
  let select = '';
  let ordenacao: { coluna: string; crescente: boolean } | null = null;
  const filtros: Array<(linha: LinhaCadencia) => LinhaCadencia | null> = [];

  // Filtro em coluna do embed: com !inner a linha sai do resultado; sem !inner
  // (left join) a linha fica e só o objeto embedado vem null.
  function aplicaEmbed(embed: string, campo: string, casa: (valor: unknown) => boolean) {
    // `prospect_cadence:prospect_cadences!inner(` ou `prospect_cadence!inner(`.
    const ehInner = new RegExp(`${embed}(:\\w+)?!inner`).test(select);
    filtros.push(linha => {
      const pai = linha.prospect_cadence;
      const ok = pai != null && casa(valorDe(pai, campo));
      if (ok) return linha;
      return ehInner ? null : { ...linha, prospect_cadence: null };
    });
  }

  function registra(coluna: string, casa: (valor: unknown) => boolean) {
    const ponto = coluna.indexOf('.');
    if (ponto === -1) {
      filtros.push(linha => (casa(valorDe(linha, coluna)) ? linha : null));
      return;
    }
    aplicaEmbed(coluna.slice(0, ponto), coluna.slice(ponto + 1), casa);
  }

  const builder = {
    select(colunas: string) {
      select = colunas;
      return builder;
    },
    eq(coluna: string, valor: unknown) {
      registra(coluna, atual => atual === valor);
      return builder;
    },
    not(coluna: string, operador: string, valor: unknown) {
      if (operador !== 'is' || valor !== null) throw new Error('não suportado no mock');
      registra(coluna, atual => atual !== null && atual !== undefined);
      return builder;
    },
    order(coluna: string, opcoes?: { ascending?: boolean }) {
      ordenacao = { coluna, crescente: opcoes?.ascending !== false };
      return builder;
    },
    then(resolve: (v: { data: unknown[]; error: null }) => unknown) {
      let data = (mocks.linhas as LinhaCadencia[])
        .map(linha =>
          filtros.reduce<LinhaCadencia | null>(
            (acc, filtro) => (acc ? filtro(acc) : null),
            linha
          )
        )
        .filter((linha): linha is LinhaCadencia => linha !== null);
      if (ordenacao) {
        const { coluna, crescente } = ordenacao;
        data = [...data].sort((a, b) => {
          const va = Number(valorDe(a, coluna) ?? 0);
          const vb = Number(valorDe(b, coluna) ?? 0);
          return crescente ? va - vb : vb - va;
        });
      }
      return Promise.resolve({ data, error: null }).then(resolve);
    },
  };
  return builder;
}

function construtorSalespeople() {
  const builder = {
    select: () => builder,
    eq: () => builder,
    maybeSingle: () => Promise.resolve({ data: { id: 'sp-1' }, error: null }),
  };
  return builder;
}

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

function tarefa(
  id: string,
  statusCadencia: string,
  extra: Partial<LinhaCadencia> = {}
): LinhaCadencia {
  return {
    id,
    status: 'pending',
    scheduled_date: getLocalISODate(),
    priority: '1',
    prospect_cadence: {
      status: statusCadencia,
      salesperson_id: 'sp-1',
      quote_id: 'q-1',
    },
    ...extra,
  };
}

describe('tarefas de cadência pausada/cancelada', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.linhas = [];
    mocks.from.mockImplementation((tabela: string) =>
      tabela === 'salespeople' ? construtorSalespeople() : construtorCadenceTasks()
    );
  });

  it('useTodaysCadenceTasks só lista tarefa de cadência ativa', async () => {
    mocks.linhas = [
      tarefa('t-ativa', 'active'),
      tarefa('t-pausada', 'paused'),
      tarefa('t-cancelada', 'cancelled'),
      tarefa('t-concluida', 'completed'),
    ];

    const { result } = renderHook(() => useTodaysCadenceTasks(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const ids = (result.current.data ?? []).map(t => t.id);
    expect(ids).toEqual(['t-ativa']);
  });

  it('useTodaysCadenceTasks usa !inner: a tarefa sai da lista em vez de vir sem o pai', async () => {
    mocks.linhas = [tarefa('t-pausada', 'paused')];

    const { result } = renderHook(() => useTodaysCadenceTasks(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Sem o !inner no select, o PostgREST manteria a linha com
    // prospect_cadence: null — e TodaysCadenceTasks.tsx lê esse objeto.
    expect(result.current.data).toEqual([]);
  });

  it('useTodaysQuoteCadenceTasks não conta tarefa de cadência pausada no badge do topo', async () => {
    mocks.linhas = [
      tarefa('t-ativa', 'active'),
      tarefa('t-pausada', 'paused'),
      tarefa('t-cancelada', 'cancelled'),
    ];

    const { result } = renderHook(() => useTodaysQuoteCadenceTasks(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toMatchObject({ count: 1 });
    expect(result.current.data?.tasks.map(t => t.id)).toEqual(['t-ativa']);
  });
});
