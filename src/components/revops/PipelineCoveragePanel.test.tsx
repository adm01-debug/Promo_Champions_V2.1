import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PipelineCoveragePanel } from './PipelineCoveragePanel';

const roles = { isAdminOrManager: true };
const coverage: { data: unknown; isLoading: boolean; error: unknown } = {
  data: null,
  isLoading: false,
  error: null,
};
const runMutate = vi.fn();

vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => roles,
}));

vi.mock('@/hooks/usePipelineCoverage', () => ({
  usePipelineCoverage: () => coverage,
  useRunPipelineCoverage: () => ({ mutate: runMutate, isPending: false }),
  useMarkCoverageRecommendation: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('PipelineCoveragePanel', () => {
  it('mostra estado vazio com ação de recálculo para gestor', () => {
    roles.isAdminOrManager = true;
    coverage.data = null;

    render(<PipelineCoveragePanel />);

    expect(screen.getByText(/nunca calculada/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /recalcular cobertura/i })
    ).toBeInTheDocument();
  });

  it('esconde o recálculo de quem não é admin nem gestor', () => {
    roles.isAdminOrManager = false;
    coverage.data = null;

    render(<PipelineCoveragePanel />);

    expect(screen.queryByRole('button', { name: /recalcular cobertura/i })).toBeNull();
    expect(screen.getByText(/peça a um gestor/i)).toBeInTheDocument();
  });

  it('renderiza totais, tabela e recomendações do último lote', () => {
    roles.isAdminOrManager = true;
    coverage.data = {
      calculated_at: '2026-12-05T12:00:00.000Z',
      period_start: '2026-12-05',
      period_end: '2027-03-05',
      target_ratio: 3,
      totals: {
        quota: 150000,
        weighted: 240000,
        pipeline: 600000,
        gap: 210000,
        deals: 12,
        coverage_ratio: 1.6,
      },
      snapshots: [
        {
          id: 's1',
          owner_id: 'v1',
          owner_name: 'Ana Vendedora',
          stage: 'proposal',
          quota_amount: 100000,
          pipeline_amount: 300000,
          weighted_pipeline: 90000,
          coverage_ratio: 0.9,
          target_ratio: 3,
          health: 'critical',
          gap_to_target: 210000,
          deals_count: 6,
        },
      ],
      recommendations: [
        {
          id: 'r1',
          snapshot_id: 's1',
          title: 'Prospectar 3 contas novas',
          action: 'Abrir 3 oportunidades no segmento corporativo',
          priority: 'high',
          expected_impact_amount: 150000,
          acted_on: false,
          ai_generated: true,
          owner_name: 'Ana Vendedora',
          stage: 'proposal',
        },
      ],
    };

    render(<PipelineCoveragePanel />);

    expect(screen.getByText('1.60x')).toBeInTheDocument();
    expect(screen.getByText('Prospectar 3 contas novas')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /marcar como feita/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Crítico')).toBeInTheDocument();
  });
});
