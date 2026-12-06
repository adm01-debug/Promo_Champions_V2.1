import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { describe, expect, it, vi } from 'vitest';

import { usePipelineCoverage } from './usePipelineCoverage';

const CALCULATED_AT = '2026-12-05T12:00:00.000Z';

const SNAPSHOTS = [
  {
    id: 's1',
    owner_id: 'v1',
    stage: 'proposal',
    quota_amount: 100000,
    pipeline_amount: 300000,
    weighted_pipeline: 90000,
    coverage_ratio: 0.9,
    target_ratio: 3,
    health: 'critical',
    gap_to_target: 210000,
    deals_count: 6,
    period_start: '2026-12-05',
    period_end: '2027-03-05',
  },
  {
    id: 's2',
    owner_id: 'v1',
    stage: 'negotiation',
    quota_amount: 100000,
    pipeline_amount: 200000,
    weighted_pipeline: 120000,
    coverage_ratio: 1.2,
    target_ratio: 3,
    health: 'weak',
    gap_to_target: 180000,
    deals_count: 4,
    period_start: '2026-12-05',
    period_end: '2027-03-05',
  },
  {
    id: 's3',
    owner_id: null,
    stage: 'qualified',
    quota_amount: 50000,
    pipeline_amount: 100000,
    weighted_pipeline: 30000,
    coverage_ratio: 0.6,
    target_ratio: 3,
    health: 'critical',
    gap_to_target: 120000,
    deals_count: 2,
    period_start: '2026-12-05',
    period_end: '2027-03-05',
  },
];

const RECOMMENDATIONS = [
  {
    id: 'r1',
    snapshot_id: 's1',
    title: 'Prospectar 3 contas novas',
    action: 'Abrir 3 oportunidades no segmento corporativo',
    priority: 'high',
    expected_impact_amount: 150000,
    acted_on: false,
    ai_generated: true,
  },
];

vi.mock('@/integrations/supabase/client', () => {
  const builder = (table: string) => {
    const result = () => {
      if (table === 'pipeline_coverage_snapshots')
        return { data: SNAPSHOTS, error: null };
      if (table === 'pipeline_coverage_recommendations')
        return { data: RECOMMENDATIONS, error: null };
      if (table === 'salespeople_public')
        return { data: [{ id: 'v1', name: 'Ana Vendedora' }], error: null };
      return { data: [], error: null };
    };
    const query: Record<string, unknown> = {
      select: () => query,
      eq: () => query,
      in: () => query,
      order: () => query,
      limit: () => query,
      maybeSingle: () =>
        Promise.resolve({ data: { calculated_at: CALCULATED_AT }, error: null }),
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve(result()).then(resolve),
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

describe('usePipelineCoverage', () => {
  it('soma a meta uma vez por vendedor e resolve o nome do dono', async () => {
    const { result } = renderHook(() => usePipelineCoverage(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const data = result.current.data!;

    // v1 aparece em dois estágios com quota 100000: não deve virar 200000.
    expect(data.totals.quota).toBe(150000);
    expect(data.totals.weighted).toBe(240000);
    expect(data.totals.pipeline).toBe(600000);
    expect(data.totals.deals).toBe(12);
    expect(data.totals.coverage_ratio).toBe(1.6);
    // gap = quota * target - ponderado = 150000*3 - 240000
    expect(data.totals.gap).toBe(210000);

    expect(data.snapshots.find(s => s.id === 's1')?.owner_name).toBe('Ana Vendedora');
    expect(data.snapshots.find(s => s.id === 's3')?.owner_name).toBe('Sem responsável');
  });

  it('liga cada recomendação ao vendedor e estágio do snapshot', async () => {
    const { result } = renderHook(() => usePipelineCoverage(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const rec = result.current.data!.recommendations.find(r => r.id === 'r1');

    expect(rec?.owner_name).toBe('Ana Vendedora');
    expect(rec?.stage).toBe('proposal');
    expect(rec?.acted_on).toBe(false);
  });
});
