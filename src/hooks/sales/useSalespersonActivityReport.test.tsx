import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let salespeople: Array<{
  id: string;
  name: string;
  avatar_url: string | null;
  role: string;
}> = [];
let porVendedor: Array<Record<string, number | string>> = [];
let porDia: Array<Record<string, number | string>> = [];
let erroContagem: { message: string } | null = null;

// A contagem passou a vir do banco (etapa 162): o mock responde por RPC e
// falha se o gancho voltar a ler `activities` direto, que truncava em 1000.
vi.mock('@/integrations/supabase/client', () => {
  const salesQuery = {
    select: () => salesQuery,
    eq: () => Promise.resolve({ data: salespeople, error: null }),
  };
  return {
    supabase: {
      from: (tabela: string) => {
        if (tabela === 'salespeople') return salesQuery;
        throw new Error(`tabela inesperada: ${tabela}`);
      },
      rpc: (nome: string, args: Record<string, unknown>) => {
        if (nome === 'bi_atividades_por_vendedor') {
          return Promise.resolve({
            data: erroContagem ? null : porVendedor,
            error: erroContagem,
          });
        }
        if (nome === 'bi_atividades_por_dia') {
          return Promise.resolve({ data: porDia, error: null });
        }
        throw new Error(`RPC inesperada: ${nome} ${JSON.stringify(args)}`);
      },
    },
  };
});

import { getLocalISODate } from '@/utils/dateHelpers';
import {
  useActivityTrend,
  useSalespersonActivityReport,
} from './useSalespersonActivityReport';

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children
  );

describe('useSalespersonActivityReport', () => {
  beforeEach(() => {
    salespeople = [];
    porVendedor = [];
    porDia = [];
    erroContagem = null;
  });

  it('usa a contagem do banco e calcula as taxas', async () => {
    salespeople = [{ id: 'sp-1', name: 'Ana', avatar_url: null, role: 'salesperson' }];
    porVendedor = [
      {
        salesperson_id: 'sp-1',
        total: '400',
        calls: '100',
        emails: '120',
        meetings: '80',
        linkedin: '50',
        whatsapp: '50',
        connected: '200',
        scheduled: '100',
        qualified: '40',
        no_answer: '150',
        not_interested: '50',
      },
    ];

    const { result } = renderHook(() => useSalespersonActivityReport(1), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const linha = result.current.data?.salespeople[0];
    expect(linha?.total_activities).toBe(400);
    expect(linha?.calls).toBe(100);
    expect(linha?.connection_rate).toBe(50);
    expect(linha?.scheduling_rate).toBe(25);
    expect(linha?.qualification_rate).toBe(10);
    expect(result.current.data?.teamSummary.total_activities).toBe(400);
  });

  it('mantém 400 atividades mesmo quando o volume passa de 1000 no total', async () => {
    salespeople = [
      { id: 'sp-1', name: 'Ana', avatar_url: null, role: 'salesperson' },
      { id: 'sp-2', name: 'Beto', avatar_url: null, role: 'salesperson' },
      { id: 'sp-3', name: 'Caio', avatar_url: null, role: 'salesperson' },
    ];
    porVendedor = salespeople.map(sp => ({
      salesperson_id: sp.id,
      total: 400,
      calls: 400,
      emails: 0,
      meetings: 0,
      linkedin: 0,
      whatsapp: 0,
      connected: 0,
      scheduled: 0,
      qualified: 0,
      no_answer: 0,
      not_interested: 0,
    }));

    const { result } = renderHook(() => useSalespersonActivityReport(1), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.teamSummary.total_activities).toBe(1200);
  });

  it('zera os números de quem não tem atividade na janela', async () => {
    salespeople = [{ id: 'sp-9', name: 'Zeca', avatar_url: null, role: 'salesperson' }];

    const { result } = renderHook(() => useSalespersonActivityReport(1), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.salespeople[0].total_activities).toBe(0);
    expect(result.current.data?.salespeople[0].connection_rate).toBe(0);
  });

  it('propaga erro da contagem', async () => {
    salespeople = [{ id: 'sp-1', name: 'Ana', avatar_url: null, role: 'salesperson' }];
    erroContagem = { message: 'permission denied' };

    const { result } = renderHook(() => useSalespersonActivityReport(1), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useActivityTrend', () => {
  beforeEach(() => {
    porDia = [];
  });

  it('preenche os dias sem atividade com zero', async () => {
    const hoje = getLocalISODate(new Date());
    porDia = [{ dia: hoje, total: '7', calls: '4', emails: '2', meetings: '1' }];

    const { result } = renderHook(() => useActivityTrend(undefined, 2), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const serie = result.current.data ?? [];
    expect(serie.length).toBeGreaterThanOrEqual(2);
    const comDados = serie.find(d => d.total === 7);
    expect(comDados).toBeDefined();
    expect(comDados?.calls).toBe(4);
    expect(serie.filter(d => d.total === 0).length).toBeGreaterThan(0);
  });
});
