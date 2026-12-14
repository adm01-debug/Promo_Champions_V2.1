import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TeamGoalProgress } from './TeamGoalProgress';

const base = {
  totalSales: 12000,
  progress: 0,
  projection: 12000,
  onTrack: false,
  daysElapsed: 10,
  daysRemaining: 20,
  dailyAverage: 1200,
  requiredDailyAverage: 0,
};

describe('TeamGoalProgress com meta ausente (etapa 065)', () => {
  it('com meta: mostra o percentual de atingimento', () => {
    render(<TeamGoalProgress {...base} totalGoal={30000} progress={40} />);
    expect(screen.getByText('40.0%')).toBeTruthy();
  });

  it('sem meta: diz que a meta não foi lançada, em vez de 0%', () => {
    render(<TeamGoalProgress {...base} totalGoal={0} />);
    expect(screen.getByText('Meta não lançada')).toBeTruthy();
    expect(screen.queryByText('0.0%')).toBeNull();
  });
});
