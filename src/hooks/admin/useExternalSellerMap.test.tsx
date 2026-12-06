import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useExternalSellerMap,
  useLinkExternalSeller,
  useUnmappedInboundSellers,
} from './useExternalSellerMap';

const MAPPED = [
  {
    id: 'm1',
    external_id: 'ana@externo.com',
    external_source: 'gift_store',
    external_email: 'ana@externo.com',
    external_name: null,
    salesperson_id: 'v1',
    updated_at: '2026-12-01T00:00:00.000Z',
  },
];

const INBOUND = [
  { seller_email: 'ana@externo.com', source: 'gift_store' },
  { seller_email: 'Bruno@Externo.com', source: 'gift_store' },
  { seller_email: 'bruno@externo.com', source: 'gift_store' },
  { seller_email: 'carla@externo.com', source: 'promogifts' },
];

type Call = { table: string; op: string; payload?: unknown; opts?: unknown };
const calls: Call[] = [];

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock('@/integrations/supabase/client', () => {
  const builder = (table: string) => {
    let mode: 'select' | 'write' = 'select';
    const query: Record<string, unknown> = {
      select: () => query,
      eq: () => query,
      in: () => query,
      not: () => query,
      order: () => query,
      limit: () => query,
      upsert: (payload: unknown, opts: unknown) => {
        mode = 'write';
        calls.push({ table, op: 'upsert', payload, opts });
        return query;
      },
      delete: () => {
        mode = 'write';
        calls.push({ table, op: 'delete' });
        return query;
      },
      then: (resolve: (value: unknown) => unknown) => {
        if (mode === 'write') {
          return Promise.resolve({ data: null, error: null }).then(resolve);
        }
        if (table === 'external_seller_map') {
          return Promise.resolve({ data: MAPPED, error: null }).then(resolve);
        }
        if (table === 'quotes_inbound') {
          return Promise.resolve({ data: INBOUND, error: null }).then(resolve);
        }
        if (table === 'salespeople_public') {
          return Promise.resolve({
            data: [{ id: 'v1', name: 'Ana Vendedora' }],
            error: null,
          }).then(resolve);
        }
        return Promise.resolve({ data: [], error: null }).then(resolve);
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
  calls.length = 0;
});

describe('useExternalSellerMap', () => {
  it('resolve o nome do vendedor do CRM no de-para', async () => {
    const { result } = renderHook(() => useExternalSellerMap(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.[0]?.salesperson_name).toBe('Ana Vendedora');
  });
});

describe('useUnmappedInboundSellers', () => {
  it('ignora quem já tem vínculo, agrupa por e-mail e conta orçamentos', async () => {
    const { result } = renderHook(() => useUnmappedInboundSellers(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const rows = result.current.data ?? [];

    // ana já está mapeada em gift_store
    expect(rows.find(r => r.external_email === 'ana@externo.com')).toBeUndefined();
    // Bruno aparece com caixa diferente: conta como um só, 2 orçamentos
    const bruno = rows.find(r => r.external_email === 'bruno@externo.com');
    expect(bruno?.quotes).toBe(2);
    expect(bruno?.external_source).toBe('gift_store');
    // ordenado por volume
    expect(rows[0]?.external_email).toBe('bruno@externo.com');
    expect(rows).toHaveLength(2);
  });
});

describe('useLinkExternalSeller', () => {
  it('faz upsert na chave única com o e-mail em minúsculas', async () => {
    const { result } = renderHook(() => useLinkExternalSeller(), { wrapper });
    await result.current.mutateAsync({
      externalEmail: ' Bruno@Externo.com ',
      externalSource: 'gift_store',
      salespersonId: 'v2',
    });

    const upsert = calls.find(c => c.op === 'upsert');
    expect(upsert?.payload).toEqual({
      external_id: 'bruno@externo.com',
      external_source: 'gift_store',
      external_email: 'bruno@externo.com',
      salesperson_id: 'v2',
    });
    expect(upsert?.opts).toEqual({ onConflict: 'external_source,external_id' });
  });
});
