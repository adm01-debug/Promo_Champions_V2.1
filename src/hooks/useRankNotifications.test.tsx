import { describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

vi.mock('@/lib/supabase/realtime', () => ({ uniqueChannelTopic: (t: string) => t }));

vi.mock('@/integrations/supabase/client', () => {
  const linhas = [
    { id: 'n1', overtaken_by_id: 'v2', old_rank: 1, new_rank: 2, is_read: false },
  ];
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    order: () => consulta,
    limit: () => Promise.resolve({ data: linhas, error: null }),
  };
  const canal = { on: () => canal, subscribe: () => canal };
  return {
    supabase: {
      from: () => consulta,
      rpc: () => Promise.resolve({ data: [{ id: 'v2', name: 'Bia' }], error: null }),
      channel: () => canal,
      removeChannel: () => undefined,
    },
  };
});

import { useRankNotifications } from './useRankNotifications';

describe('useRankNotifications', () => {
  it('nomeia quem ultrapassou pela lista de vendedores ativos', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useRankNotifications('v1'), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={qc}>{children}</QueryClientProvider>
      ),
    });

    await waitFor(() => expect(result.current.notifications).toHaveLength(1));
    expect(result.current.notifications?.[0]?.overtaker_name).toBe('Bia');
    expect(result.current.unreadCount).toBe(1);
  });
});
