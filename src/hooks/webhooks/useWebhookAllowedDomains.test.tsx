import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  linhas: [
    {
      id: 'd1',
      pattern: 'api.acme.com',
      description: 'ERP do cliente',
      created_by: 'u1',
      created_at: '2026-12-01T10:00:00.000Z',
      updated_at: '2026-12-01T10:00:00.000Z',
    },
  ] as Record<string, unknown>[],
  erroSelect: null as Record<string, unknown> | null,
  inserido: null as Record<string, unknown> | null,
  erroInsert: null as Record<string, unknown> | null,
  deletado: null as string | null,
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock('@/integrations/supabase/client', () => {
  const builder = () => ({
    select: () => ({
      order: () =>
        Promise.resolve({
          data: estado.erroSelect ? null : estado.linhas,
          error: estado.erroSelect,
        }),
    }),
    insert: (payload: Record<string, unknown>) => {
      estado.inserido = payload;
      return Promise.resolve({ data: null, error: estado.erroInsert });
    },
    delete: () => ({
      eq: (_coluna: string, valor: string) => {
        estado.deletado = valor;
        return Promise.resolve({ data: null, error: null });
      },
    }),
  });
  return {
    supabase: {
      from: () => builder(),
      auth: { getUser: () => Promise.resolve({ data: { user: { id: 'admin-1' } } }) },
    },
  };
});

const {
  useWebhookAllowedDomains,
  useCreateWebhookAllowedDomain,
  useDeleteWebhookAllowedDomain,
  validarPadrao,
  normalizarPadrao,
  mensagemDeErro,
} = await import('./useWebhookAllowedDomains');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

describe('validarPadrao', () => {
  it('aceita host exato e sufixo de um nível', () => {
    expect(validarPadrao('api.acme.com')).toBeNull();
    expect(validarPadrao('*.acme.com')).toBeNull();
  });

  it('recusa URL, porta, espaço e vazio', () => {
    expect(validarPadrao('https://api.acme.com')).toMatch(/sem https/i);
    expect(validarPadrao('api.acme.com:443')).toMatch(/sem https/i);
    expect(validarPadrao('api acme')).toMatch(/sem https/i);
    expect(validarPadrao('')).toMatch(/Informe o domínio/);
    expect(validarPadrao('acme_com')).toMatch(/api\.cliente\.com/);
  });

  it('normaliza caixa e ponto final', () => {
    expect(normalizarPadrao('  API.Acme.COM. ')).toBe('api.acme.com');
    expect(validarPadrao('  API.Acme.COM. ')).toBeNull();
  });
});

describe('mensagemDeErro', () => {
  it('traduz os códigos do Postgres que o usuário pode causar', () => {
    expect(mensagemDeErro({ code: '23505' })).toMatch(/já está liberado/);
    expect(mensagemDeErro({ code: '23514' })).toMatch(/Formato recusado/);
    expect(mensagemDeErro({ code: '42501' })).toMatch(/Só administradores/);
    expect(mensagemDeErro({ code: 'XX000' })).toMatch(/Não foi possível/);
  });
});

describe('useWebhookAllowedDomains', () => {
  it('lista os domínios cadastrados', async () => {
    estado.erroSelect = null;
    const { result } = renderHook(() => useWebhookAllowedDomains(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.[0]?.pattern).toBe('api.acme.com');
  });

  it('propaga erro de leitura para a mensagem de permissão', async () => {
    estado.erroSelect = { code: '42501', message: 'permission denied' };
    const { result } = renderHook(() => useWebhookAllowedDomains(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mensagemDeErro(result.current.error)).toMatch(/Só administradores/);
    estado.erroSelect = null;
  });
});

describe('mutações', () => {
  it('grava o padrão normalizado e o autor', async () => {
    estado.inserido = null;
    estado.erroInsert = null;
    const { result } = renderHook(() => useCreateWebhookAllowedDomain(), { wrapper });
    result.current.mutate({ pattern: ' API.Acme.com ', description: '  ' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(estado.inserido).toEqual({
      pattern: 'api.acme.com',
      description: null,
      created_by: 'admin-1',
    });
  });

  it('não chega ao banco quando o formato é inválido', async () => {
    estado.inserido = null;
    const { result } = renderHook(() => useCreateWebhookAllowedDomain(), { wrapper });
    result.current.mutate({ pattern: 'https://api.acme.com' });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(estado.inserido).toBeNull();
  });

  it('remove pelo id', async () => {
    estado.deletado = null;
    const { result } = renderHook(() => useDeleteWebhookAllowedDomain(), { wrapper });
    result.current.mutate('d1');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(estado.deletado).toBe('d1');
  });
});
