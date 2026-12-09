import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  tables: {} as Record<string, { data: unknown; error: unknown; count?: number }>,
  selects: [] as Array<{ table: string; cols: string }>,
  rpc: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('sonner', () => ({ toast: mocks.toast }));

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
        gte: chain,
        not: chain,
        order: chain,
        limit: chain,
        range: chain,
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve(mocks.tables[table] ?? { data: [], error: null }).then(resolve),
      });
      return q;
    },
  },
}));

import {
  useConsultaEmail,
  useConsultaPais,
  useFalhasDeLogin,
  useRegistrarEventoSeguranca,
  useSimularRateLimit,
  useStatusMfaUsuarios,
  useVisitantesIdentificados,
} from './useAdminSeguranca';

function envoltorio() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

const POLITICA = { limiar: 5, janelaMinutos: 15 };

beforeEach(() => {
  mocks.tables = {};
  mocks.selects = [];
  mocks.rpc.mockReset();
  mocks.toast.success.mockReset();
  mocks.toast.error.mockReset();
});

describe('useFalhasDeLogin', () => {
  it('agrupa falhas recentes por e-mail e aplica a política', async () => {
    const agora = Date.now();
    const iso = (min: number) => new Date(agora - min * 60_000).toISOString();
    mocks.tables.login_attempts = {
      data: [1, 2, 3, 4, 5].map(m => ({
        email: 'alvo@x.com',
        success: false,
        created_at: iso(m),
        ip_address: '1.1.1.1',
      })),
      error: null,
    };
    const { result } = renderHook(() => useFalhasDeLogin(POLITICA), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.linhas).toHaveLength(1);
    expect(result.current.data?.linhas[0]).toMatchObject({
      email: 'alvo@x.com',
      falhas: 5,
      nivel: 'bloqueado',
    });
  });

  it('devolve lista vazia sem tentativas', async () => {
    mocks.tables.login_attempts = { data: [], error: null };
    const { result } = renderHook(() => useFalhasDeLogin(POLITICA), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.linhas).toEqual([]);
  });

  it('expõe o erro de leitura', async () => {
    mocks.tables.login_attempts = { data: null, error: new Error('rls') };
    const { result } = renderHook(() => useFalhasDeLogin(POLITICA), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useConsultaEmail', () => {
  it('chama as quatro funções com e-mail, janela e IP sentinela', async () => {
    mocks.rpc.mockImplementation(async (nome: string) => {
      const valores: Record<string, unknown> = {
        count_failed_login_attempts: 7,
        check_failed_attempts: 6,
        count_reset_requests_24h: 2,
        has_pending_reset_request: true,
      };
      return { data: valores[nome], error: null };
    });
    const { result } = renderHook(
      () => useConsultaEmail({ email: 'a@x.com', janelaMinutos: 15 }),
      { wrapper: envoltorio() }
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      email: 'a@x.com',
      janelaMinutos: 15,
      falhasPorEmailOuIp: 7,
      falhasPorEmail: 6,
      resets24h: 2,
      resetPendente: true,
    });
    expect(mocks.rpc).toHaveBeenCalledWith('count_failed_login_attempts', {
      check_email: 'a@x.com',
      check_ip: 'sem-ip-informado',
      window_minutes: 15,
    });
    expect(mocks.rpc).toHaveBeenCalledWith('check_failed_attempts', {
      p_email: 'a@x.com',
      p_minutes: 15,
    });
  });

  it('não consulta sem parâmetros e propaga erro de RPC', async () => {
    const { result: ocioso } = renderHook(() => useConsultaEmail(null), {
      wrapper: envoltorio(),
    });
    expect(ocioso.current.fetchStatus).toBe('idle');
    expect(mocks.rpc).not.toHaveBeenCalled();

    mocks.rpc.mockResolvedValue({ data: null, error: new Error('forbidden') });
    const { result } = renderHook(
      () => useConsultaEmail({ email: 'a@x.com', ip: ' 9.9.9.9 ', janelaMinutos: 15 }),
      { wrapper: envoltorio() }
    );
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mocks.rpc).toHaveBeenCalledWith(
      'count_failed_login_attempts',
      expect.objectContaining({ check_ip: '9.9.9.9' })
    );
  });
});

describe('useConsultaPais', () => {
  it('devolve se o país está bloqueado', async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    const { result } = renderHook(() => useConsultaPais('RU'), { wrapper: envoltorio() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ codigo: 'RU', bloqueado: true });
    expect(mocks.rpc).toHaveBeenCalledWith('is_country_blocked', {
      check_country_code: 'RU',
    });
  });
});

describe('useSimularRateLimit', () => {
  it('chama check_rate_limit e devolve a primeira linha', async () => {
    mocks.rpc.mockResolvedValue({
      data: [{ allowed: false, remaining: 0, reset_at: '2026-12-09T13:00:00Z' }],
      error: null,
    });
    const { result } = renderHook(() => useSimularRateLimit(), { wrapper: envoltorio() });
    let retorno: Awaited<ReturnType<typeof result.current.mutateAsync>> | undefined;
    await act(async () => {
      retorno = await result.current.mutateAsync({
        identificador: 'a@x.com',
        acao: 'login',
      });
    });
    expect(mocks.rpc).toHaveBeenCalledWith('check_rate_limit', {
      p_identifier: 'a@x.com',
      p_action: 'login',
    });
    expect(retorno?.allowed).toBe(false);
  });

  it('avisa com toast quando a RPC falha', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('x') });
    const { result } = renderHook(() => useSimularRateLimit(), { wrapper: envoltorio() });
    await act(async () => {
      await result.current.mutateAsync({ identificador: 'a', acao: 'b' }).catch(() => {});
    });
    expect(mocks.toast.error).toHaveBeenCalled();
  });
});

describe('useVisitantesIdentificados', () => {
  it('mascara o IP e nunca devolve o valor completo', async () => {
    mocks.tables.website_visitor_logs = {
      data: [
        {
          id: 'v1',
          company_name: 'Acme',
          domain: 'acme.com',
          page_viewed: '/precos',
          referrer: 'google',
          duration_seconds: 30,
          identified_at: '2026-12-01T10:00:00Z',
          legal_basis: 'legitimate_interest',
          consent_record_id: null,
          retention_expires_at: '2027-03-01T10:00:00Z',
          ip_address: '203.0.113.45',
        },
      ],
      error: null,
    };
    const { result } = renderHook(() => useVisitantesIdentificados(), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.[0]?.ipMascarado).toBe('203.0.x.x');
    expect(JSON.stringify(result.current.data)).not.toContain('203.0.113.45');
    expect(result.current.data?.[0]?.temConsentimento).toBe(false);
  });
});

describe('useRegistrarEventoSeguranca', () => {
  it('grava por log_security_event e avisa com toast', async () => {
    mocks.rpc.mockResolvedValue({ data: 'evento-1', error: null });
    const { result } = renderHook(() => useRegistrarEventoSeguranca(), {
      wrapper: envoltorio(),
    });
    await act(async () => {
      await result.current.mutateAsync({
        tipo: 'aparelho_perdido',
        severidade: 'high',
        descricao: 'Notebook perdido',
      });
    });
    expect(mocks.rpc).toHaveBeenCalledWith('log_security_event', {
      p_event_type: 'aparelho_perdido',
      p_severity: 'high',
      p_description: 'Notebook perdido',
      p_metadata: { origem: 'painel_admin_seguranca' },
    });
    expect(mocks.toast.success).toHaveBeenCalled();
  });

  it('avisa do erro sem esconder a falha', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('not_authenticated') });
    const { result } = renderHook(() => useRegistrarEventoSeguranca(), {
      wrapper: envoltorio(),
    });
    await act(async () => {
      await result.current
        .mutateAsync({ tipo: 'x', severidade: 'low', descricao: 'y' })
        .catch(() => {});
    });
    expect(mocks.toast.error).toHaveBeenCalled();
    expect(mocks.toast.success).not.toHaveBeenCalled();
  });
});

describe('useStatusMfaUsuarios', () => {
  it('consulta is_mfa_enabled por usuário e marca falha individual como não consultada', async () => {
    mocks.tables.salespeople = {
      data: [
        {
          id: 's1',
          name: 'Ana',
          email: 'ana@x.com',
          is_active: true,
          auth_user_id: 'u1',
        },
        { id: 's2', name: 'Bia', email: null, is_active: false, auth_user_id: 'u2' },
        { id: 's3', name: 'Caio', email: 'c@x.com', is_active: true, auth_user_id: 'u3' },
      ],
      error: null,
      count: 3,
    };
    mocks.rpc.mockImplementation(async (_n: string, args: { check_user_id: string }) => {
      if (args.check_user_id === 'u1') return { data: true, error: null };
      if (args.check_user_id === 'u2') return { data: false, error: null };
      return { data: null, error: new Error('x') };
    });
    const { result } = renderHook(() => useStatusMfaUsuarios(0), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.total).toBe(3);
    expect(result.current.data?.usuarios.map(u => u.mfa)).toEqual([true, false, null]);
  });

  it('expõe o erro de leitura dos usuários', async () => {
    mocks.tables.salespeople = { data: null, error: new Error('rls') };
    const { result } = renderHook(() => useStatusMfaUsuarios(0), {
      wrapper: envoltorio(),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
