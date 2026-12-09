import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const estado = vi.hoisted(() => ({
  metricas: { data: [] as unknown[], isLoading: false },
  avancadas: { data: new Map<string, unknown>() },
}));

vi.mock('@/hooks/cadences/useCadenceMetrics', () => ({
  useCadenceMetrics: () => estado.metricas,
}));
vi.mock('@/hooks/cadences/useCadenceAbAssignments', () => ({
  useCadenceAdvancedStats: () => estado.avancadas,
}));
vi.mock('./CadenceAbAssignmentsPanel', () => ({ CadenceAbAssignmentsPanel: () => null }));

import { CadenceMetricsPanel } from './CadenceMetricsPanel';

const metrica = {
  cadence_id: 'c1',
  cadence_name: 'Prospecção',
  total_enrolled: 10,
  active_count: 4,
  paused_count: 1,
  completed_count: 0,
  cancelled_count: 0,
  auto_paused_count: 0,
  total_tasks: 20,
  tasks_completed: 10,
  tasks_skipped: 0,
  completion_rate: 50,
  reply_rate: 20,
  conversion_rate: 10,
};

describe('CadenceMetricsPanel', () => {
  beforeEach(() => {
    estado.metricas = { data: [metrica], isLoading: false };
    estado.avancadas = { data: new Map() };
  });

  it('mostra cliques e agendados do snapshot de cadence_advanced_stats', () => {
    estado.avancadas = {
      data: new Map([
        [
          'c1',
          { cadence_id: 'c1', click_rate: 12.5, bookings_count: 3, recorded_at: null },
        ],
      ]),
    };
    render(<CadenceMetricsPanel />);
    expect(screen.getByText('12.5%')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('sem snapshot mostra traço, não um 0% inventado', () => {
    render(<CadenceMetricsPanel />);
    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.queryByText('0%')).toBeNull();
  });

  it('estado vazio', () => {
    estado.metricas = { data: [], isLoading: false };
    render(<CadenceMetricsPanel />);
    expect(screen.getByText(/Sem dados suficientes ainda/)).toBeTruthy();
  });
});
