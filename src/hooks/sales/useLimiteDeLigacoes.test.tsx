import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContactFrequencyConfig } from '@/types/sales';

const estado = vi.hoisted(() => ({
  linhas: {} as Record<string, unknown[]>,
  erro: null as { message: string } | null,
  filtros: [] as string[],
  tabelas: [] as string[],
  regras: null as ContactFrequencyConfig | null,
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => {
      estado.tabelas.push(tabela);
      const q: Record<string, unknown> = {};
      for (const metodo of ['select', 'in', 'eq', 'neq', 'is', 'gte']) {
        q[metodo] = (...args: unknown[]) => {
          estado.filtros.push(`${tabela}.${metodo}(${args.join(',')})`);
          return q;
        };
      }
      q.then = (ok: (v: unknown) => unknown) =>
        Promise.resolve({
          data: estado.linhas[tabela] ?? [],
          error: estado.erro,
        }).then(ok);
      return q;
    },
  },
}));

vi.mock('@/hooks/sales/useContactFrequencyRules', async importOriginal => ({
  ...(await importOriginal<typeof import('@/hooks/sales/useContactFrequencyRules')>()),
  useContactFrequencyRules: () => ({
    savedRules: estado.regras,
    isLoading: false,
    isError: false,
  }),
}));

import { useLimiteDeLigacoes } from './useLimiteDeLigacoes';
import { DEFAULT_CONTACT_FREQUENCY } from './useContactFrequencyRules';

function renderizar(ids: string[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useLimiteDeLigacoes(ids), {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children),
  });
}

describe('useLimiteDeLigacoes', () => {
  beforeEach(() => {
    estado.linhas = {};
    estado.erro = null;
    estado.filtros = [];
    estado.tabelas = [];
    estado.regras = null;
  });

  it('soma discagens, atividades e tarefas sem contar duas vezes o resultado da discagem', async () => {
    estado.linhas = {
      twilio_call_sessions: [{ sale_id: 's1' }, { sale_id: 's1' }],
      call_logs: [{ sale_id: 's1' }],
      activities: [{ sale_id: 's1' }, { sale_id: 's2' }],
      cadence_tasks: [{ prospect_cadence: { sale_id: 's1' } }],
    };

    const { result } = renderizar(['s1', 's2']);

    await waitFor(() =>
      expect(result.current.ligacoesPorVenda).toEqual({ s1: 4, s2: 1 })
    );
    expect(result.current.limite).toBe(DEFAULT_CONTACT_FREQUENCY.max_calls_per_day);
    expect(estado.filtros).toContain('call_logs.is(call_sid,)');
    expect(estado.filtros).toContain('activities.eq(activity_type,call)');
    expect(estado.filtros.some(f => f.startsWith('activities.gte(created_at,'))).toBe(
      true
    );
  });

  it('limite zero não consulta ligações', () => {
    estado.regras = { ...DEFAULT_CONTACT_FREQUENCY, max_calls_per_day: 0 };

    const { result } = renderizar(['s1']);

    expect(result.current.limite).toBe(0);
    expect(estado.tabelas).toEqual([]);
  });

  it('sinaliza erro quando a contagem falha', async () => {
    estado.erro = { message: 'sem permissão' };

    const { result } = renderizar(['s1']);

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
