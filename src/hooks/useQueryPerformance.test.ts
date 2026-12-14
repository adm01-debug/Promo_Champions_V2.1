import { QueryCache, QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { getQueryMetrics, monitorQueryCache } from './useQueryPerformance';

describe('monitorQueryCache', () => {
  it('registra sucesso e erro de consultas reais e ignora setQueryData manual', async () => {
    const cache = new QueryCache();
    const parar = monitorQueryCache(cache);
    const client = new QueryClient({
      queryCache: cache,
      defaultOptions: { queries: { retry: false } },
    });
    const antes = getQueryMetrics().totalQueries;

    await client.fetchQuery({ queryKey: ['ok'], queryFn: async () => 1 });
    await client
      .fetchQuery({
        queryKey: ['falha'],
        queryFn: async () => {
          throw new Error('x');
        },
      })
      .catch(() => {});
    client.setQueryData(['manual'], 2);

    const m = getQueryMetrics();
    expect(m.totalQueries - antes).toBe(2);
    expect(m.byQueryKey['["ok"]']?.count).toBe(1);
    expect(m.byQueryKey['["falha"]']?.errors).toBe(1);
    expect(m.byQueryKey['["manual"]']).toBeUndefined();

    parar();
    await client.fetchQuery({ queryKey: ['depois'], queryFn: async () => 3 });
    expect(getQueryMetrics().byQueryKey['["depois"]']).toBeUndefined();
  });
});
