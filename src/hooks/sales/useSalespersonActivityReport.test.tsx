import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getLocalISODate } from '@/utils/dateHelpers';

const from = vi.fn();
const rpc = vi.fn();

const salespeopleRows = [
  { id: 'sp-a', name: 'Ana', avatar_url: null, role: 'salesperson' },
  { id: 'sp-b', name: 'Bruno', avatar_url: null, role: 'salesperson' },
  { id: 'sp-c', name: 'Carla', avatar_url: null, role: 'salesperson' },
];

let countRows: {
  salesperson_id: string;
  activity_type: string | null;
  outcome: string | null;
  total: number;
}[] = [];

let trendRows: {
  dia: string;
  total: number;
  calls: number;
  emails: number;
  meetings: number;
}[] = [];

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => {
      from(table);
      const query = {
        select: () => query,
        eq: () => Promise.resolve({ data: salespeopleRows, error: null }),
      };
      return query;
    },
    rpc: (...args: unknown[]) => {
      rpc(...args);
      const data = args[0] === 'bi_atividades_por_dia' ? trendRows : countRows;
      return Promise.resolve({ data, error: null });
    },
  },
}));

const { useSalespersonActivityReport, useActivityTrend } = await import(
  './useSalespersonActivityReport'
);

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client }, children);
}

describe('useSalespersonActivityReport — contagem no banco (etapa 162)', () => {
  beforeEach(() => {
    from.mockClear();
    rpc.mockClear();
    countRows = [];
    trendRows = [];
  });

  it('conta pela RPC agregada e não pede activities inteira', async () => {
    countRows = [
      { salesperson_id: 'sp-a', activity_type: 'call', outcome: 'connected', total: 640 },
      { salesperson_id: 'sp-a', activity_type: 'call', outcome: 'no_answer', total: 360 },
      { salesperson_id: 'sp-a', activity_type: 'email', outcome: null, total: 200 },
    ];

    const { result } = renderHook(() => useSalespersonActivityReport(1), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(rpc).toHaveBeenCalledWith('fn_activity_counts_by_salesperson', {
      p_start: expect.any(String),
      p_end: expect.any(String),
    });

    // Nenhuma consulta a `activities` com seleção de linhas — era o que estourava o corte de 1000.
    expect(from).not.toHaveBeenCalledWith('activities');

    const ana = result.current.data?.salespeople.find(sp => sp.salesperson_id === 'sp-a');
    // 1200 atividades: acima do corte de 1000 que truncava o relatório antigo.
    expect(ana?.total_activities).toBe(1200);
    expect(ana?.calls).toBe(1000);
    expect(ana?.emails).toBe(200);
    expect(ana?.connected).toBe(640);
    expect(ana?.no_answer).toBe(360);
    expect(ana?.connection_rate).toBeCloseTo((640 / 1200) * 100, 5);
  });

  it('devolve zeros para vendedor sem atividade no período', async () => {
    countRows = [
      {
        salesperson_id: 'sp-a',
        activity_type: 'meeting',
        outcome: 'scheduled',
        total: 5,
      },
    ];

    const { result } = renderHook(() => useSalespersonActivityReport(1), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const carla = result.current.data?.salespeople.find(
      sp => sp.salesperson_id === 'sp-c'
    );
    expect(carla?.total_activities).toBe(0);
    expect(carla?.calls).toBe(0);
    expect(carla?.connection_rate).toBe(0);
  });

  it('soma o time inteiro, não só o topo', async () => {
    countRows = [
      { salesperson_id: 'sp-a', activity_type: 'call', outcome: null, total: 700 },
      { salesperson_id: 'sp-b', activity_type: 'call', outcome: null, total: 600 },
    ];

    const { result } = renderHook(() => useSalespersonActivityReport(1), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.teamSummary.total_activities).toBe(1300);
    expect(result.current.data?.teamSummary.total_calls).toBe(1300);
    expect(result.current.data?.teamSummary.top_performer_id).toBe('sp-a');
  });
});

describe('useActivityTrend — contagem diária no banco (etapa 162)', () => {
  beforeEach(() => {
    from.mockClear();
    rpc.mockClear();
    countRows = [];
    trendRows = [];
  });

  it('agrega pela RPC diária e não pede activities linha a linha', async () => {
    const hoje = getLocalISODate(new Date());
    trendRows = [{ dia: hoje, total: 4200, calls: 3000, emails: 900, meetings: 300 }];

    const { result } = renderHook(() => useActivityTrend(undefined, 30), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(rpc).toHaveBeenCalledWith('bi_atividades_por_dia', {
      p_desde: expect.any(String),
      p_ate: expect.any(String),
    });

    // Era aqui que o corte de 1000 linhas do PostgREST escondia atividade.
    expect(from).not.toHaveBeenCalledWith('activities');

    const dia = result.current.data?.find(d => d.date === hoje);
    expect(dia?.total).toBe(4200);
    expect(dia?.calls).toBe(3000);
    expect(dia?.emails).toBe(900);
    expect(dia?.meetings).toBe(300);
  });

  it('mantém no eixo os dias sem atividade', async () => {
    trendRows = [];

    const { result } = renderHook(() => useActivityTrend(undefined, 7), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.length).toBeGreaterThanOrEqual(7);
    expect(result.current.data?.every(d => d.total === 0)).toBe(true);
  });

  it('filtra por vendedor quando um é informado', async () => {
    const { result } = renderHook(() => useActivityTrend('sp-a', 30), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(rpc).toHaveBeenCalledWith('bi_atividades_por_dia', {
      p_desde: expect.any(String),
      p_ate: expect.any(String),
      p_salesperson_id: 'sp-a',
    });
  });
});
