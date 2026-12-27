import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ estado: {} as Record<string, unknown> }));

vi.mock('@/hooks/useProgressiveGoals', () => ({
  useProgressiveGoals: () => ({
    goals: [],
    isLoading: false,
    isError: false,
    getLabel: (tipo: string) => ({ label: tipo, icon: '🎯', unit: '' }),
    getLevelTitle: () => 'Iniciante',
    ...mocks.estado,
  }),
}));

vi.mock('@/components/competitive/RegistrarAvancoMetaDialog', () => ({
  RegistrarAvancoMetaDialog: () => <button>Registrar avanço</button>,
}));

import { ProgressiveGoals } from './ProgressiveGoals';

const meta = (goal_type: string) => ({
  id: goal_type,
  salesperson_id: 'v1',
  goal_type,
  current_level: 2,
  current_target: 13000,
  current_progress: 2000,
  multiplier: 1.3,
  completed_levels: 1,
  total_xp_earned: 0,
});

describe('ProgressiveGoals', () => {
  beforeEach(() => {
    mocks.estado = {};
  });

  it('meta de receita avança pela venda: sem registro manual e sem XP zerado', () => {
    mocks.estado = { goals: [meta('revenue')] };
    render(<ProgressiveGoals salespersonId="v1" />);
    expect(screen.getByText(/Avança automaticamente/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Registrar avanço/ })).toBeNull();
    expect(screen.queryByText(/XP total/)).toBeNull();
  });

  it('outros tipos continuam com o registro manual', () => {
    mocks.estado = { goals: [meta('calls')] };
    render(<ProgressiveGoals salespersonId="v1" />);
    expect(screen.getByRole('button', { name: /Registrar avanço/ })).toBeInTheDocument();
  });

  it('falha de leitura aparece como erro, não como lista vazia', () => {
    mocks.estado = { isError: true };
    render(<ProgressiveGoals salespersonId="v1" />);
    expect(screen.getByRole('alert')).toHaveTextContent('carregar as metas');
  });
});
