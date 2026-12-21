import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Client } from '@/types';
import type { ClientsPage } from '@/services/clientService';

const mocks = vi.hoisted(() => ({
  deleteClient: vi.fn(),
  updateClient: vi.fn(),
}));

const toast = vi.hoisted(() => ({
  error: vi.fn(),
  success: vi.fn(),
}));

vi.mock('@/services/clientService', () => ({
  clientService: {
    deleteClient: mocks.deleteClient,
    updateClient: mocks.updateClient,
  },
}));

vi.mock('sonner', () => ({ toast }));

vi.mock('@/hooks/semantic/useIndexEntity', () => ({
  useIndexEntity: () => ({ index: vi.fn() }),
}));

const { useDeleteClient, useUpdateClient } = await import('./useClients');

const client = (id: string, name: string) => ({ id, name }) as Client;

const PAGE_QUERY = { search: '', sortBy: 'name_asc', page: 1, pageSize: 20 };

/** Semeia os três formatos de cache que convivem sob o prefixo ['clients']. */
function createSeededClient() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false },
    },
  });

  queryClient.setQueryData<ClientsPage>(['clients', 'page', PAGE_QUERY], {
    rows: [client('c1', 'Alfa'), client('c2', 'Beta')],
    total: 2,
  });
  queryClient.setQueryData<Client[]>(
    ['clients'],
    [client('c1', 'Alfa'), client('c2', 'Beta')]
  );
  queryClient.setQueryData<Client | null>(
    ['clients', 'by-name', 'Alfa'],
    client('c1', 'Alfa')
  );

  return queryClient;
}

function wrapperFor(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('mutations de cliente com a página paginada em cache', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.deleteClient.mockResolvedValue(undefined);
    mocks.updateClient.mockResolvedValue({ id: 'c1' });
  });

  it('exclui no servidor mesmo com o cache no formato { rows, total }', async () => {
    const queryClient = createSeededClient();
    const { result } = renderHook(() => useDeleteClient(), {
      wrapper: wrapperFor(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync('c1');
    });

    expect(mocks.deleteClient).toHaveBeenCalledWith('c1');
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('remove a linha otimista de cada formato de cache e corrige o total', async () => {
    const queryClient = createSeededClient();
    const { result } = renderHook(() => useDeleteClient(), {
      wrapper: wrapperFor(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync('c1');
    });

    expect(
      queryClient.getQueryData<ClientsPage>(['clients', 'page', PAGE_QUERY])
    ).toEqual({
      rows: [client('c2', 'Beta')],
      total: 1,
    });
    expect(queryClient.getQueryData<Client[]>(['clients'])).toEqual([
      client('c2', 'Beta'),
    ]);
    expect(
      queryClient.getQueryData<Client | null>(['clients', 'by-name', 'Alfa'])
    ).toBeNull();
  });

  it('salva a edição no servidor e aplica o patch otimista nos três formatos', async () => {
    const queryClient = createSeededClient();
    const { result } = renderHook(() => useUpdateClient(), {
      wrapper: wrapperFor(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({ id: 'c1', name: 'Alfa Editado' });
    });

    expect(mocks.updateClient).toHaveBeenCalledWith('c1', { name: 'Alfa Editado' });
    expect(toast.error).not.toHaveBeenCalled();
    expect(
      queryClient.getQueryData<ClientsPage>(['clients', 'page', PAGE_QUERY])?.rows[0]
        ?.name
    ).toBe('Alfa Editado');
    expect(queryClient.getQueryData<Client[]>(['clients'])?.[0]?.name).toBe(
      'Alfa Editado'
    );
    expect(
      queryClient.getQueryData<Client | null>(['clients', 'by-name', 'Alfa'])?.name
    ).toBe('Alfa Editado');
  });
});
