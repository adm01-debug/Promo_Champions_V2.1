import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allowConsoleError } from '@/test/consoleGuard';
import { useUpdatePortfolioSetting } from './usePortfolioSettings';

/**
 * `portfolio_settings` guarda REGRA GLOBAL de rotação de carteira e a policy de
 * escrita exige admin ("Admins can manage portfolio_settings", ALL com
 * has_role(admin)).
 *
 * O ponto destes testes: um UPDATE que a RLS esconde afeta ZERO linha e NÃO
 * levanta erro — diferente do INSERT, que devolve 42501. Antes do `.select()`
 * no fim do update, quem não é admin recebia o toast verde "Configuração salva
 * com sucesso" com a regra da empresa intacta.
 */

/** Linhas que o `.select('id')` do update devolve; `[]` = RLS escondeu a linha. */
let linhasAlteradas: Array<{ id: string }> = [];
let erroDoUpdate: { message: string } | null = null;

vi.mock('@/integrations/supabase/client', () => {
  const update = () => {
    const q = {
      eq: () => q,
      select: () => Promise.resolve({ data: linhasAlteradas, error: erroDoUpdate }),
    };
    return q;
  };
  const select = () => {
    const q = {
      eq: () => q,
      single: () => Promise.resolve({ data: { id: 'linha-existente' }, error: null }),
    };
    return q;
  };
  return {
    supabase: {
      from: () => ({ select, update, insert: () => Promise.resolve({ error: null }) }),
    },
  };
});

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function envolver() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

describe('useUpdatePortfolioSetting', () => {
  beforeEach(() => {
    linhasAlteradas = [];
    erroDoUpdate = null;
  });

  it('falha quando o update não altera linha nenhuma (RLS de não-admin)', async () => {
    // O onError do hook loga em DEV; o erro no console é esperado aqui.
    allowConsoleError('Error updating setting');
    linhasAlteradas = [];
    const { result } = renderHook(() => useUpdatePortfolioSetting(), {
      wrapper: envolver(),
    });

    result.current.mutate({ key: 'inactivity_threshold_days', value: '180' });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toContain('Nenhuma linha alterada');
    expect(result.current.isSuccess).toBe(false);
  });

  it('conclui quando o update devolve a linha alterada (admin)', async () => {
    linhasAlteradas = [{ id: 'linha-existente' }];
    const { result } = renderHook(() => useUpdatePortfolioSetting(), {
      wrapper: envolver(),
    });

    result.current.mutate({ key: 'inactivity_threshold_days', value: '180' });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.isError).toBe(false);
  });
});
