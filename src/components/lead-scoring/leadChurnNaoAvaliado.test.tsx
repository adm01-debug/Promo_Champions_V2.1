import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { ScoredLead } from '@/hooks/useLeadScoring';

vi.mock('./LeadScoreExplainCard', () => ({ LeadScoreExplainCard: () => null }));

const { LeadChurnAlertsPanel } = await import('./LeadChurnAlertsPanel');
const { LeadNeuralDossier } = await import('./LeadNeuralDossier');

const lead: ScoredLead = {
  id: 'lead-0001',
  name: 'Cliente A',
  email: 'a@b.c',
  score: 60,
  category: 'Warm',
  scoreSource: 'local',
  factors: {
    companySize: 0,
    industry: 0,
    jobTitle: 0,
    engagement: 0,
    source: 0,
    behavior: 0,
  },
};

const panel = (evaluatedCount: number, totalCount: number) =>
  render(
    <TooltipProvider>
      <LeadChurnAlertsPanel
        alerts={[]}
        churnFilter="all"
        onChurnFilterChange={vi.fn()}
        onAttendAlert={vi.fn()}
        onSelectLead={vi.fn()}
        hasLeads
        hotCount={0}
        evaluatedCount={evaluatedCount}
        totalCount={totalCount}
      />
    </TooltipProvider>
  );

describe('risco de churn sem avaliação', () => {
  it('não anuncia base segura quando nenhum lead foi avaliado', () => {
    panel(0, 3);
    expect(screen.getByText('Risco de churn não avaliado')).toBeInTheDocument();
    expect(screen.queryByText(/Base Segura/)).not.toBeInTheDocument();
  });

  it('diz quantos foram avaliados quando a cobertura é parcial', () => {
    panel(1, 3);
    expect(
      screen.getByText('Sem alertas nos 1 de 3 leads avaliados')
    ).toBeInTheDocument();
  });

  it('mantém base segura quando todos foram avaliados', () => {
    panel(3, 3);
    expect(screen.getByText('Base Segura: Sem Riscos')).toBeInTheDocument();
  });

  it('dossiê mostra não avaliado em vez de 0% estável', () => {
    render(<LeadNeuralDossier lead={lead} isOpen onClose={vi.fn()} />);
    expect(screen.getByText('NÃO AVALIADO')).toBeInTheDocument();
    expect(screen.queryByText('STABLE PATTERN')).not.toBeInTheDocument();
    expect(screen.queryByText('0%')).not.toBeInTheDocument();
  });
});
