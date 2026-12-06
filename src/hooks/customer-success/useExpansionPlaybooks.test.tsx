import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  descreverConfig,
  gatilhoInerte,
  useAccountTiers,
  useDeletePlaybook,
  useExpansionPlaybooks,
  useSavePlaybook,
  useTogglePlaybook,
  type ExpansionPlaybook,
} from './useExpansionPlaybooks';

const PLAYBOOKS: ExpansionPlaybook[] = [
  {
    id: 'p1',
    name: 'Contas premium',
    description: null,
    trigger_type: 'tier',
    trigger_config: { tiers: ['enterprise'] },
    recommended_action: 'Ligar',
    expansion_type: 'upsell',
    is_active: true,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  },
];

type Chamada = { table: string; op: string; payload?: unknown; filtro?: unknown };
const chamadas: Chamada[] = [];
let erro: { message: string } | null = null;

const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock('sonner', () => ({
  toast: {
    success: (m: string) => toastSuccess(m),
    error: (m: string) => toastError(m),
  },
}));

vi.mock('@/integrations/supabase/client', () => {
  const builder = (table: string) => {
    let escrita = false;
    const query: Record<string, unknown> = {
      select: () => query,
      order: () => query,
      limit: () => query,
      eq: (col: string, valor: unknown) => {
        const ultima = chamadas[chamadas.length - 1];
        if (ultima && escrita) ultima.filtro = { [col]: valor };
        return query;
      },
      insert: (payload: unknown) => {
        escrita = true;
        chamadas.push({ table, op: 'insert', payload });
        return query;
      },
      update: (payload: unknown) => {
        escrita = true;
        chamadas.push({ table, op: 'update', payload });
        return query;
      },
      delete: () => {
        escrita = true;
        chamadas.push({ table, op: 'delete' });
        return query;
      },
      then: (resolve: (value: unknown) => unknown) => {
        if (erro) return Promise.resolve({ data: null, error: erro }).then(resolve);
        if (escrita) return Promise.resolve({ data: null, error: null }).then(resolve);
        if (table === 'expansion_playbooks') {
          return Promise.resolve({ data: PLAYBOOKS, error: null }).then(resolve);
        }
        return Promise.resolve({
          data: [{ tier: 'mid_market' }, { tier: 'enterprise' }, { tier: null }],
          error: null,
        }).then(resolve);
      },
    };
    return query;
  };
  return { supabase: { from: (table: string) => builder(table) } };
});

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children
  );

beforeEach(() => {
  chamadas.length = 0;
  erro = null;
  toastSuccess.mockClear();
  toastError.mockClear();
});

describe('useExpansionPlaybooks', () => {
  it('lê os playbooks cadastrados', async () => {
    const { result } = renderHook(() => useExpansionPlaybooks(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.[0]?.name).toBe('Contas premium');
  });
});

describe('useAccountTiers', () => {
  it('devolve as faixas distintas das contas, ordenadas e sem vazio', async () => {
    const { result } = renderHook(() => useAccountTiers(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(['enterprise', 'mid_market']);
  });
});

describe('useSavePlaybook', () => {
  const input = {
    name: 'Saúde alta',
    description: null,
    trigger_type: 'health_score' as const,
    trigger_config: { min_score: 80 },
    recommended_action: null,
    expansion_type: 'upsell' as const,
    is_active: true,
  };

  it('faz insert quando não há id', async () => {
    const { result } = renderHook(() => useSavePlaybook(), { wrapper });
    await result.current.mutateAsync({ input });

    expect(chamadas[0]?.op).toBe('insert');
    expect(chamadas[0]?.payload).toEqual(input);
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Playbook criado.'));
  });

  it('faz update filtrando pelo id quando está editando', async () => {
    const { result } = renderHook(() => useSavePlaybook(), { wrapper });
    await result.current.mutateAsync({ id: 'p1', input });

    expect(chamadas[0]?.op).toBe('update');
    expect(chamadas[0]?.filtro).toEqual({ id: 'p1' });
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Playbook atualizado.')
    );
  });

  it('traduz a recusa da RLS', async () => {
    erro = { message: 'new row violates row-level security policy' };
    const { result } = renderHook(() => useSavePlaybook(), { wrapper });

    await expect(result.current.mutateAsync({ input })).rejects.toBeTruthy();
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        'Só admin ou gestor pode mexer nos playbooks de expansão.'
      )
    );
  });
});

describe('useTogglePlaybook e useDeletePlaybook', () => {
  it('ativa pelo id', async () => {
    const { result } = renderHook(() => useTogglePlaybook(), { wrapper });
    await result.current.mutateAsync({ id: 'p1', isActive: false });

    expect(chamadas[0]).toMatchObject({
      op: 'update',
      payload: { is_active: false },
      filtro: { id: 'p1' },
    });
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith('Playbook desativado.')
    );
  });

  it('exclui pelo id', async () => {
    const { result } = renderHook(() => useDeletePlaybook(), { wrapper });
    await result.current.mutateAsync('p1');

    expect(chamadas[0]).toMatchObject({ op: 'delete', filtro: { id: 'p1' } });
  });
});

describe('descreverConfig e gatilhoInerte', () => {
  it('descreve cada gatilho conhecido', () => {
    expect(descreverConfig(PLAYBOOKS[0] as ExpansionPlaybook)).toBe('Faixas: enterprise');
    expect(
      descreverConfig({
        ...(PLAYBOOKS[0] as ExpansionPlaybook),
        trigger_type: 'health_score',
        trigger_config: { min_score: 80 },
      })
    ).toBe('Nota de saúde mínima: 80');
    expect(
      descreverConfig({
        ...(PLAYBOOKS[0] as ExpansionPlaybook),
        trigger_type: 'usage_threshold',
        trigger_config: {},
      })
    ).toBe('Adoção mínima: 60');
  });

  it('marca como inerte o gatilho que o detector não avalia', () => {
    // O detector tem `default: match = false` para qualquer outro valor.
    expect(gatilhoInerte('nps')).toBe(true);
    expect(gatilhoInerte('tier')).toBe(false);
  });
});
