import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DealPreviewCard } from './DealPreviewCard';
import { calculateRiskLevel, STATUS_LABELS } from './dealRiskCalculator';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ select: () => new Promise(() => {}) }) },
}));

const ENCERRADOS = [
  ['won', 'Fechado'],
  ['closed', 'Fechado'],
  ['completed', 'Fechado'],
  ['lost', 'Perdido'],
  ['cancelled', 'Perdido'],
  ['archived', 'Arquivado'],
] as const;

describe('assistente de vendas — negócio encerrado', () => {
  it.each(ENCERRADOS)('%s não recebe alerta de risco nem ação', (status, rotulo) => {
    const risco = calculateRiskLevel(30, 60, status);
    expect(risco.label).toBe('Concluído');
    expect(STATUS_LABELS[status]?.label).toBe(rotulo);

    render(
      <QueryClientProvider client={new QueryClient()}>
        <DealPreviewCard
          dealId="d1"
          clientName="Cliente"
          productName="Brinde"
          amount={100}
          status={status}
        />
      </QueryClientProvider>
    );
    expect(screen.getByText(rotulo)).toBeInTheDocument();
    expect(screen.queryByText('Ação Recomendada')).not.toBeInTheDocument();
  });

  it('negócio aberto continua recebendo análise de risco', () => {
    expect(calculateRiskLevel(30, 60, 'proposal').label).toBe('Alto Risco');
  });
});
