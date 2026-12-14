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

/** Mutáveis: cada teste troca o que o banco falso devolve. */
type MapaFalso = {
  id: string;
  external_id: string;
  external_source: string;
  external_email: string | null;
  external_name: string | null;
  salesperson_id: string;
  updated_at: string;
};
type InboundFalso = { seller_email: string; source: string; raw_payload?: unknown };

let MAPPED_ATUAL: MapaFalso[] = MAPPED;
let INBOUND_ATUAL: InboundFalso[] = INBOUND;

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
          return Promise.resolve({ data: MAPPED_ATUAL, error: null }).then(resolve);
        }
        if (table === 'quotes_inbound') {
          return Promise.resolve({ data: INBOUND_ATUAL, error: null }).then(resolve);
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
  MAPPED_ATUAL = MAPPED;
  INBOUND_ATUAL = INBOUND;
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

describe('useUnmappedInboundSellers com id do vendedor no raw_payload', () => {
  it('usa o id do sistema externo como chave do v?nculo', async () => {
    INBOUND_ATUAL = [
      {
        seller_email: 'sirlei@externo.com',
        source: 'gift_store',
        raw_payload: { seller_id: 'uuid-sirlei' },
      },
      {
        seller_email: 'sirlei@externo.com',
        source: 'gift_store',
        raw_payload: { seller_id: 'uuid-sirlei' },
      },
    ];

    const { result } = renderHook(() => useUnmappedInboundSellers(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const rows = result.current.data ?? [];

    expect(rows).toHaveLength(1);
    expect(rows[0]?.external_id).toBe('uuid-sirlei');
    expect(rows[0]?.external_email).toBe('sirlei@externo.com');
    expect(rows[0]?.quotes).toBe(2);
  });

  it('considera vinculado quando o id do sistema externo j? tem de-para', async () => {
    MAPPED_ATUAL = [
      ...MAPPED,
      {
        id: 'm2',
        external_id: 'uuid-sirlei',
        external_source: 'gift_store',
        external_email: null,
        external_name: null,
        salesperson_id: 'v2',
        updated_at: '2026-12-02T00:00:00.000Z',
      },
    ];
    INBOUND_ATUAL = [
      {
        seller_email: 'sirlei@externo.com',
        source: 'gift_store',
        raw_payload: { seller_id: 'uuid-sirlei' },
      },
    ];

    const { result } = renderHook(() => useUnmappedInboundSellers(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data ?? []).toHaveLength(0);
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

  it('grava a chave do CRM (id do sistema externo) quando ela existe', async () => {
    const { result } = renderHook(() => useLinkExternalSeller(), { wrapper });
    await result.current.mutateAsync({
      externalEmail: 'Sirlei@Externo.com',
      externalSource: 'gift_store',
      salespersonId: 'v2',
      externalId: 'UUID-Sirlei',
    });

    const upsert = calls.find(c => c.op === 'upsert');
    expect(upsert?.payload).toEqual({
      external_id: 'uuid-sirlei',
      external_source: 'gift_store',
      external_email: 'sirlei@externo.com',
      salesperson_id: 'v2',
    });
  });
});
