import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { contarPorSeveridade, useSecurityEvents } from './useSecurityEvents';

const EVENTOS = [
  {
    id: 'e1',
    event_type: 'hard_delete',
    severity: 'critical',
    description: 'Exclusão definitiva de cliente',
    created_at: '2026-12-03T12:00:00.000Z',
    ip_address: '10.0.0.1',
    user_agent: 'curl/8',
    metadata: { table: 'clients' },
    user_id: 'auth-1',
  },
  {
    id: 'e2',
    event_type: 'slo_burn_rate',
    severity: 'high',
    description: 'Queima de orçamento de erro',
    created_at: '2026-12-02T12:00:00.000Z',
    ip_address: null,
    user_agent: null,
    metadata: null,
    user_id: null,
  },
];

const filtrosAplicados: Array<{ col: string; valor: unknown }> = [];
let limiteUsado: number | null = null;

vi.mock('@/integrations/supabase/client', () => {
  const builder = (table: string) => {
    const query: Record<string, unknown> = {
      select: () => query,
      order: () => query,
      limit: (n: number) => {
        limiteUsado = n;
        return query;
      },
      eq: (col: string, valor: unknown) => {
        filtrosAplicados.push({ col, valor });
        return query;
      },
      in: () => query,
      then: (resolve: (value: unknown) => unknown) => {
        if (table === 'security_events') {
          return Promise.resolve({ data: EVENTOS, error: null }).then(resolve);
        }
        return Promise.resolve({
          data: [{ auth_user_id: 'auth-1', name: 'Ana Vendedora' }],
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
  filtrosAplicados.length = 0;
  limiteUsado = null;
});

describe('useSecurityEvents', () => {
  it('resolve o nome de quem causou o evento e mantém Sistema quando não há usuário', async () => {
    const { result } = renderHook(() => useSecurityEvents(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(limiteUsado).toBe(100);
    expect(result.current.data?.[0]?.actor_name).toBe('Ana Vendedora');
    expect(result.current.data?.[1]?.actor_name).toBeNull();
    expect(result.current.data?.[1]?.user_id).toBeNull();
  });

  it('aplica o filtro de severidade na consulta', async () => {
    const { result } = renderHook(() => useSecurityEvents({ severity: 'critical' }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(filtrosAplicados).toEqual([{ col: 'severity', valor: 'critical' }]);
  });
});

describe('contarPorSeveridade', () => {
  it('conta por severidade e ignora valor fora do CHECK do banco', () => {
    const contagem = contarPorSeveridade([
      { severity: 'critical' },
      { severity: 'critical' },
      { severity: 'low' },
      { severity: 'inexistente' },
    ] as never);

    expect(contagem).toEqual({ critical: 2, high: 0, medium: 0, low: 1 });
  });
});
