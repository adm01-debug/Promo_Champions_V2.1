/**
 * PERMISSÃO VEM DO BANCO — trava a fonte da lista de permissões do hook
 * (cluster "permission-matrix-sem-efeito").
 *
 * Antes, `usePermissions` montava a lista a partir de
 * `src/config/role-permissions.json` e nunca olhava `public.role_permissions`,
 * a tabela que a tela Configurações > Permissões grava. O caso
 * "lê a concessão do banco" abaixo falha no código antigo: com o banco
 * concedendo só `deals:read` ao vendedor, o JSON ainda devolvia `deals:write`.
 */
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePermissions } from './usePermissions';

interface LinhaPermissao {
  permission_name: string;
  resource: string;
  action: string;
}

let linhaDePapel: { role: string } | null = null;
let linhasDaRpc: LinhaPermissao[] = [];
let erroDaRpc: { message: string } | null = null;

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('@/integrations/supabase/client', () => {
  interface Construtor {
    select: () => Construtor;
    eq: () => Construtor;
    order: () => Construtor;
    limit: () => Construtor;
    maybeSingle: () => Promise<{ data: { role: string } | null; error: null }>;
  }

  const construtor: Construtor = {
    select: () => construtor,
    eq: () => construtor,
    order: () => construtor,
    limit: () => construtor,
    maybeSingle: () => Promise.resolve({ data: linhaDePapel, error: null }),
  };

  return {
    supabase: {
      from: () => construtor,
      rpc: () =>
        Promise.resolve({
          data: erroDaRpc ? null : linhasDaRpc,
          error: erroDaRpc,
        }),
    },
  };
});

function montarWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
}

function linha(nome: string): LinhaPermissao {
  const [resource, action] = nome.split(':');
  return { permission_name: nome, resource: resource ?? nome, action: action ?? nome };
}

describe('usePermissions', () => {
  beforeEach(() => {
    linhaDePapel = null;
    linhasDaRpc = [];
    erroDaRpc = null;
  });

  it('sem papel em user_roles devolve zero permissões (fail-closed)', async () => {
    linhaDePapel = null;
    linhasDaRpc = [linha('deals:read')];

    const { result } = renderHook(() => usePermissions(), {
      wrapper: montarWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.role).toBeNull();
    expect(result.current.permissions).toEqual([]);
    expect(result.current.hasPermission('deals:read')).toBe(false);
    expect(result.current.canAccess('clients', 'read')).toBe(false);
  });

  it('lê a concessão do banco, não o JSON do papel', async () => {
    linhaDePapel = { role: 'salesperson' };
    linhasDaRpc = [linha('deals:read')];

    const { result } = renderHook(() => usePermissions(), {
      wrapper: montarWrapper(),
    });

    await waitFor(() => expect(result.current.role).toBe('salesperson'));

    expect(result.current.permissions).toEqual(['deals:read']);
    expect(result.current.hasPermission('deals:read')).toBe(true);
    // O JSON dá `deals:write` ao vendedor; o banco, nesta montagem, não dá.
    expect(result.current.hasPermission('deals:write')).toBe(false);
    expect(result.current.canAccess('clients', 'write')).toBe(false);
  });

  it('papel com zero linhas no banco perde o acesso (a matriz passa a valer)', async () => {
    linhaDePapel = { role: 'manager' };
    linhasDaRpc = [];

    const { result } = renderHook(() => usePermissions(), {
      wrapper: montarWrapper(),
    });

    await waitFor(() => expect(result.current.role).toBe('manager'));

    expect(result.current.permissions).toEqual([]);
    expect(result.current.hasPermission('reports:read')).toBe(false);
    expect(result.current.isManager).toBe(true);
  });

  it('curinga do banco devolve acesso total ao admin', async () => {
    linhaDePapel = { role: 'admin' };
    linhasDaRpc = [{ permission_name: '*', resource: '*', action: '*' }];

    const { result } = renderHook(() => usePermissions(), {
      wrapper: montarWrapper(),
    });

    await waitFor(() => expect(result.current.role).toBe('admin'));

    expect(result.current.permissions).toEqual(['*']);
    expect(result.current.hasPermission('qualquer:coisa')).toBe(true);
    expect(result.current.hasAllPermissions(['deals:delete', 'users:read'])).toBe(true);
    expect(result.current.isAdmin).toBe(true);
  });

  // Este caso é o que PROVA a troca de fonte. O anterior (admin + curinga) passa
  // igual com o código antigo, porque src/config/role-permissions.json:4 já dá
  // admin = ["*"] — ele guarda a regressão "admin não perde acesso", não a fonte.
  // Vendedor NÃO tem '*' no JSON, então ver '*' aqui só é possível lendo o banco.
  it('a lista vem da RPC, não do JSON: vendedor com curinga no banco recebe curinga', async () => {
    linhaDePapel = { role: 'salesperson' };
    linhasDaRpc = [{ permission_name: '*', resource: '*', action: '*' }];

    const { result } = renderHook(() => usePermissions(), {
      wrapper: montarWrapper(),
    });

    await waitFor(() => expect(result.current.role).toBe('salesperson'));

    expect(result.current.permissions).toEqual(['*']);
    expect(result.current.hasPermission('clients:delete')).toBe(true);
    expect(result.current.isAdmin).toBe(false);
  });

  it('RPC fora do ar cai no JSON do papel (não tranca todo mundo)', async () => {
    linhaDePapel = { role: 'salesperson' };
    erroDaRpc = { message: 'network error' };

    const { result } = renderHook(() => usePermissions(), {
      wrapper: montarWrapper(),
    });

    await waitFor(() => expect(result.current.role).toBe('salesperson'));

    expect(result.current.hasPermission('deals:read')).toBe(true);
    expect(result.current.hasPermission('deals:write')).toBe(true);
    expect(result.current.hasPermission('clients:delete')).toBe(false);
  });
});
