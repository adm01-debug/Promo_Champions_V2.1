import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const rows = vi.hoisted(() => {
  const row = (direction: string, status: string) => ({
    channel: 'whatsapp',
    direction,
    status,
    created_at: '2026-12-26T12:00:00.000Z',
  });
  return [
    row('outbound', 'replied'),
    row('outbound', 'sent'),
    row('outbound', 'failed'),
    row('inbound', 'delivered'),
  ];
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({ gte: () => Promise.resolve({ data: rows, error: null }) }),
    }),
  },
}));

const { useChannelStats } = await import('./useMultichannel');

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

describe('useChannelStats', () => {
  it('calcula a taxa de resposta sobre os envios que saíram', async () => {
    const { result } = renderHook(() => useChannelStats(30), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());

    const whatsapp = result.current.data!.stats.find(s => s.channel === 'whatsapp');
    expect(whatsapp).toMatchObject({
      outbound: 3,
      inbound: 1,
      replied: 1,
      responseRate: 50,
    });
  });
});
