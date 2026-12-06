import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useOnboardingJourneys,
  useStartOnboarding,
  useToggleOnboardingStep,
} from './useOnboardingJourneys';

const JOURNEYS = [
  {
    id: 'j1',
    account_id: 'acc1',
    status: 'in_progress',
    template_key: 'standard',
    current_step: 1,
    total_steps: 3,
    started_at: '2026-12-01T00:00:00.000Z',
    completed_at: null,
    created_at: '2026-12-01T00:00:00.000Z',
    accounts: { name: 'Conta Alpha' },
    onboarding_steps: [
      {
        id: 'st2',
        title: 'Acessos enviados',
        description: null,
        status: 'pending',
        order_index: 1,
        due_date: null,
        completed_at: null,
      },
      {
        id: 'st1',
        title: 'Kickoff',
        description: null,
        status: 'completed',
        order_index: 0,
        due_date: null,
        completed_at: '2026-12-02T00:00:00.000Z',
      },
    ],
  },
];

type Call = { table: string; op: string; payload?: unknown };
const calls: Call[] = [];
/** Linhas devolvidas por `onboarding_steps.select()` no recálculo da jornada. */
let stepsAfterUpdate = [
  { id: 'st1', status: 'completed' },
  { id: 'st2', status: 'completed' },
];

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/integrations/supabase/client', () => {
  const builder = (table: string) => {
    let mode: 'select' | 'insert' | 'update' = 'select';
    const query: Record<string, unknown> = {
      select: () => query,
      eq: () => query,
      in: () => query,
      order: () => query,
      limit: () => query,
      single: () => {
        if (mode === 'insert' && table === 'onboarding_journeys') {
          return Promise.resolve({ data: { id: 'j-novo' }, error: null });
        }
        return Promise.resolve({ data: null, error: null });
      },
      insert: (payload: unknown) => {
        mode = 'insert';
        calls.push({ table, op: 'insert', payload });
        return query;
      },
      update: (payload: unknown) => {
        mode = 'update';
        calls.push({ table, op: 'update', payload });
        return query;
      },
      then: (resolve: (value: unknown) => unknown) => {
        if (mode !== 'select') {
          return Promise.resolve({ data: null, error: null }).then(resolve);
        }
        if (table === 'onboarding_journeys') {
          return Promise.resolve({ data: JOURNEYS, error: null }).then(resolve);
        }
        if (table === 'onboarding_steps') {
          return Promise.resolve({ data: stepsAfterUpdate, error: null }).then(resolve);
        }
        return Promise.resolve({ data: [], error: null }).then(resolve);
      },
    };
    return query;
  };

  return {
    supabase: {
      from: (table: string) => builder(table),
      rpc: () => Promise.resolve({ data: 'sp1', error: null }),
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
  calls.length = 0;
});

describe('useOnboardingJourneys', () => {
  it('ordena etapas por order_index e calcula o progresso real', async () => {
    const { result } = renderHook(() => useOnboardingJourneys(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const j = (result.current.data ?? [])[0];

    expect(j?.account_name).toBe('Conta Alpha');
    expect(j?.steps.map(s => s.id)).toEqual(['st1', 'st2']);
    expect(j?.steps[0]?.completed).toBe(true);
    expect(j?.steps[1]?.completed).toBe(false);
    // 1 de 2 etapas concluídas
    expect(j?.progress).toBe(50);
  });
});

describe('useStartOnboarding', () => {
  it('cria a jornada com dono e o roteiro padrão de 6 etapas', async () => {
    const { result } = renderHook(() => useStartOnboarding(), { wrapper });
    await result.current.mutateAsync('acc9');

    const journeyInsert = calls.find(
      c => c.table === 'onboarding_journeys' && c.op === 'insert'
    );
    const stepsInsert = calls.find(
      c => c.table === 'onboarding_steps' && c.op === 'insert'
    );

    expect(journeyInsert?.payload).toMatchObject({
      account_id: 'acc9',
      owner_salesperson_id: 'sp1',
      status: 'in_progress',
      total_steps: 6,
    });
    expect(Array.isArray(stepsInsert?.payload)).toBe(true);
    expect((stepsInsert?.payload as unknown[]).length).toBe(6);
    expect((stepsInsert?.payload as Array<{ journey_id: string }>)[0]?.journey_id).toBe(
      'j-novo'
    );
  });
});

describe('useToggleOnboardingStep', () => {
  it('fecha a jornada quando a última etapa é marcada', async () => {
    stepsAfterUpdate = [
      { id: 'st1', status: 'completed' },
      { id: 'st2', status: 'completed' },
    ];

    const { result } = renderHook(() => useToggleOnboardingStep(), { wrapper });
    const out = await result.current.mutateAsync({
      journeyId: 'j1',
      stepId: 'st2',
      completed: true,
    });

    expect(out.status).toBe('completed');
    const journeyUpdate = calls.find(
      c => c.table === 'onboarding_journeys' && c.op === 'update'
    );
    expect(journeyUpdate?.payload).toMatchObject({
      current_step: 2,
      total_steps: 2,
      status: 'completed',
    });
  });

  it('volta a jornada para não iniciada quando nenhuma etapa fica marcada', async () => {
    stepsAfterUpdate = [
      { id: 'st1', status: 'pending' },
      { id: 'st2', status: 'pending' },
    ];

    const { result } = renderHook(() => useToggleOnboardingStep(), { wrapper });
    const out = await result.current.mutateAsync({
      journeyId: 'j1',
      stepId: 'st1',
      completed: false,
    });

    expect(out.status).toBe('not_started');
    const stepUpdate = calls.find(
      c => c.table === 'onboarding_steps' && c.op === 'update'
    );
    expect(stepUpdate?.payload).toMatchObject({ status: 'pending', completed_at: null });
  });
});
