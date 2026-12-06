import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EnhancedActivityCard } from './EnhancedActivityCard';
import type { ActivityGoalProgress } from '@/hooks/activities/useActivityGoals';

const vendedor: ActivityGoalProgress = {
  salesperson_id: 'sp-1',
  salesperson_name: 'Ana Souza',
  avatar_url: null,
  role: 'SDR',
  goals: { calls: 20, emails: 30, meetings: 4, linkedin: 10, whatsapp: 10 },
  current: { calls: 17, emails: 25, meetings: 3, linkedin: 8, whatsapp: 9 },
  progress: {
    calls: 85,
    emails: 83,
    meetings: 75,
    linkedin: 80,
    whatsapp: 90,
    overall: 85,
  },
  hasGoals: true,
};

describe('EnhancedActivityCard', () => {
  it('mostra nivel e XP derivados do progresso das metas', () => {
    render(<EnhancedActivityCard data={vendedor} />);
    expect(screen.getByText('Nível 9')).toBeInTheDocument();
    expect(screen.getByText('50/100 XP')).toBeInTheDocument();
    expect(screen.getByText('+50 XP para o Próximo Nível')).toBeInTheDocument();
  });

  it('nao mostra o texto fixo de 125 XP da maquete', () => {
    render(<EnhancedActivityCard data={vendedor} />);
    expect(screen.queryByText('+125 XP para o Próximo Nível')).not.toBeInTheDocument();
  });

  it('nao mostra selo de reacoes sorteado nem botao que nao grava nada', () => {
    const { container } = render(<EnhancedActivityCard data={vendedor} />);
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });
});
