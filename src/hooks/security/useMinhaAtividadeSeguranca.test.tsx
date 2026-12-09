import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  tables: {} as Record<string, { data: unknown; error: unknown; count?: number }>,
  selects: [] as Array<{ table: string; cols: string }>,
  rpc: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: mocks.rpc,
    from: (table: string) => {
      const q: Record<string, unknown> = {};
      const chain = () => q;
      Object.assign(q, {
        select: (cols: string) => {
          mocks.selects.push({ table, cols });
          return q;
        },
        eq: chain,
        order: chain,
        limit: chain,
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve(mocks.tables[table] ?? { data: [], error: null }).then(resolve),
      });
      return q;
    },
  },
}));

import {
  useEsteDispositivo,
  useMeuHistoricoDeSenha,
  useMeusAcessosADados,
  useMinhasSessoes,
  useMinhasTentativasMfa,
} from './useMinhaAtividadeSeguranca';

function envoltorio() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

beforeEach(() => {
  mocks.tables = {};
  mocks.selects = [];
  mocks.rpc.mockReset();
});

describe('useMinhasSessoes', () => {
  it('converte o INET em texto', async () => {
    mocks.tables.session_activity = {
      data: [
        {
          id: 'a1',
          action: 'login',
          ip_address: '10.0.0.5',
          user_agent: 'x',
          created_at: '2026-12-01T10:00:00Z',
        },
      ],
      error: null,
    };
    const { result } = renderHook(() => useMinhasSessoes('u1'), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.[0]?.ip_address).toBe('10.0.0.5');
  });

  it('não consulta sem usuário', () => {
    const { result } = renderHook(() => useMinhasSessoes(undefined), {
      wrapper: envoltorio(),
    });
    expect(result.current.fetchStatus).toBe('idle');
  });

  it('expõe erro de leitura', async () => {
    mocks.tables.session_activity = { data: null, error: new Error('x') };
    const { result } = renderHook(() => useMinhasSessoes('u1'), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useMeusAcessosADados / useMinhasTentativasMfa', () => {
  it('leem as respectivas tabelas', async () => {
    mocks.tables.data_access_log = {
      data: [
        {
          id: 'd1',
          table_name: 'clients',
          action: 'select',
          record_id: null,
          created_at: null,
        },
      ],
      error: null,
    };
    mocks.tables.mfa_verification_attempts = {
      data: [
        { id: 'm1', method: 'totp', success: true, ip_address: null, created_at: null },
      ],
      error: null,
    };
    const a = renderHook(() => useMeusAcessosADados('u1'), { wrapper: envoltorio() });
    const m = renderHook(() => useMinhasTentativasMfa('u1'), { wrapper: envoltorio() });
    await waitFor(() => expect(a.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(m.result.current.isSuccess).toBe(true));
    expect(a.result.current.data?.[0]?.table_name).toBe('clients');
    expect(m.result.current.data?.[0]?.method).toBe('totp');
  });
});

describe('useMeuHistoricoDeSenha', () => {
  it('nunca seleciona o hash da senha', async () => {
    mocks.tables.password_history = {
      data: [{ created_at: '2026-11-01T10:00:00Z' }],
      error: null,
      count: 3,
    };
    const { result } = renderHook(() => useMeuHistoricoDeSenha('u1'), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ total: 3, ultima: '2026-11-01T10:00:00Z' });
    const consulta = mocks.selects.find(s => s.table === 'password_history');
    expect(consulta?.cols).not.toMatch(/password_hash|\*/);
  });

  it('histórico vazio devolve total zero', async () => {
    mocks.tables.password_history = { data: [], error: null, count: 0 };
    const { result } = renderHook(() => useMeuHistoricoDeSenha('u1'), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ total: 0, ultima: null });
  });
});

describe('useEsteDispositivo', () => {
  it('reconhece o navegador quando alguma combinação com IP já visto é conhecida', async () => {
    mocks.rpc.mockImplementation(async (nome: string, args: Record<string, string>) => {
      if (nome === 'generate_device_fingerprint') {
        return { data: `fp:${args.p_ip_address}`, error: null };
      }
      return { data: args.p_fingerprint === 'fp:10.0.0.9', error: null };
    });
    const { result } = renderHook(
      () => useEsteDispositivo('u1', ['10.0.0.9', '10.0.0.9']),
      {
        wrapper: envoltorio(),
      }
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ reconhecido: true, testados: 2 });
  });

  it('não reconhece quando nenhuma combinação existe', async () => {
    mocks.rpc.mockImplementation(async (nome: string) =>
      nome === 'generate_device_fingerprint'
        ? { data: 'fp', error: null }
        : { data: false, error: null }
    );
    const { result } = renderHook(() => useEsteDispositivo('u1', []), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.reconhecido).toBe(false);
  });

  it('propaga erro da RPC', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('x') });
    const { result } = renderHook(() => useEsteDispositivo('u1', []), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
