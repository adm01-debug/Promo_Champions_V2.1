import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountHealth } from '@/hooks/useCustomerSuccess';

const agendarMutate = vi.fn();
const agendarEstado = { mutate: agendarMutate, isPending: false };
vi.mock('@/hooks/customer-success/useAgendarRetencao', () => ({
  useAgendarRetencao: () => agendarEstado,
  tituloDaCall: (n: string) => `Call de retenção: ${n}`,
}));

import { ChurnRiskDetailDialog } from './ChurnRiskDetailDialog';

function conta(over: Partial<AccountHealth> = {}): AccountHealth {
  return {
    account_id: 'acc-1',
    account_name: 'Padaria Central',
    tier: 'enterprise',
    health_status: 'at_risk',
    health_score: 38,
    churn_risk: 'critical',
    expansion_potential: 10,
    days_since_last_activity: 47,
    total_revenue: 120000,
    recommended_action: 'Manter cadência regular',
    health_factors: [
      { label: 'Atividade', status: 'bad', value: '47d' },
      { label: 'Sentimento', status: 'warning', value: 'Neutro' },
    ],
    ...over,
  };
}

function montar(c: AccountHealth | null = conta()) {
  return render(<ChurnRiskDetailDialog account={c} open onOpenChange={() => {}} />);
}

describe('ChurnRiskDetailDialog — fatores medidos, nao literais', () => {
  beforeEach(() => {
    agendarMutate.mockClear();
    agendarEstado.isPending = false;
  });

  it('mostra os fatores que a edge function calculou', () => {
    montar();

    expect(screen.getByText('Atividade')).toBeInTheDocument();
    expect(screen.getByText('47d')).toBeInTheDocument();
    expect(screen.getByText('Sentimento')).toBeInTheDocument();
    expect(screen.getByText('Neutro')).toBeInTheDocument();
    // Dias sem atividade vem do campo real da conta.
    expect(screen.getByText('47 dias')).toBeInTheDocument();
  });

  it('nao mostra mais os tres fatores inventados', () => {
    montar();

    expect(screen.queryByText(/-42% vs mês anterior/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Score 0\.22/)).not.toBeInTheDocument();
    expect(screen.queryByText(/últimas 2 chamadas gravadas/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Champion da conta/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Engajamento em Queda/i)).not.toBeInTheDocument();
  });

  it('nao finge comparacao com benchmark de tier', () => {
    montar();

    // Era "Este score está 62% abaixo do benchmark para o tier enterprise",
    // que é só 100 - health_score, não comparação com referência nenhuma.
    expect(screen.queryByText(/abaixo do benchmark/i)).not.toBeInTheDocument();
    expect(screen.getByText(/tier enterprise/i)).toBeInTheDocument();
  });

  it('nao chama a acao recomendada de plano de IA', () => {
    montar();

    expect(screen.queryByText(/plano de recuperação ia/i)).not.toBeInTheDocument();
    expect(screen.getByText(/ação recomendada/i)).toBeInTheDocument();
  });

  it('diz que nao ha fator medido em vez de inventar um', () => {
    montar(conta({ health_factors: undefined }));

    expect(screen.getByText(/nenhum fator de saúde medido/i)).toBeInTheDocument();
  });
});

describe('ChurnRiskDetailDialog — agendar call de retencao', () => {
  beforeEach(() => {
    agendarMutate.mockClear();
    agendarEstado.isPending = false;
  });

  it('nao agenda sem data: o botao fica desabilitado', () => {
    montar();

    expect(screen.getByRole('button', { name: /agendar call/i })).toBeDisabled();
  });

  it('agenda com a conta, a data e a hora escolhidas', async () => {
    montar();

    await userEvent.type(screen.getByLabelText(/^data$/i), '2026-12-10');
    await userEvent.type(screen.getByLabelText(/hora/i), '14:30');
    await userEvent.click(screen.getByRole('button', { name: /agendar call/i }));

    expect(agendarMutate).toHaveBeenCalledTimes(1);
    expect(agendarMutate).toHaveBeenCalledWith({
      accountName: 'Padaria Central',
      dueDate: '2026-12-10',
      dueTime: '14:30',
      observacao: 'Manter cadência regular',
    });
  });

  it('hora em branco vai como undefined, nao como string vazia', async () => {
    montar();

    await userEvent.type(screen.getByLabelText(/^data$/i), '2026-12-10');
    await userEvent.click(screen.getByRole('button', { name: /agendar call/i }));

    expect(agendarMutate.mock.calls[0]?.[0]).toMatchObject({ dueTime: undefined });
  });
});
