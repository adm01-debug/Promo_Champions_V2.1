import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderComQuery } from '@/test/g3Render';
import { chamadasDe, limparFake, operacao, responder } from '@/test/g3SupabaseFake';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});

import { LeadSourceBudgetManager } from './LeadSourceBudgetManager';

describe('LeadSourceBudgetManager', () => {
  beforeEach(() => limparFake());

  it('mostra o estado vazio quando nenhuma origem tem orçamento', async () => {
    responder('from:lead_source_configs', { data: [] });
    responder('from:sales', { data: [] });
    renderComQuery(<LeadSourceBudgetManager />);

    expect(
      await screen.findByText(/Nenhuma origem com orçamento cadastrado/)
    ).toBeInTheDocument();
  });

  it('casa o orçamento cadastrado com o CPL e o ROI calculados pela análise', async () => {
    responder('from:lead_source_configs', {
      data: [
        {
          id: 'c1',
          source_name: 'inbound',
          monthly_budget: 1000,
          target_cpl: 100,
          is_active: true,
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
    });
    // 2 leads de inbound, 1 fechado em R$ 30.000. Investimento = 1000 x 3 meses.
    // CPL = 3000 / 2 = 1500 (acima do alvo de 100); ROI = 30000 / 3000 = 10.
    responder('from:sales', {
      data: [
        { id: 's1', source: 'inbound', status: 'won', amount: 30000 },
        { id: 's2', source: 'inbound', status: 'qualified', amount: 5000 },
      ],
    });
    renderComQuery(<LeadSourceBudgetManager />);

    expect(await screen.findByText('Inbound')).toBeInTheDocument();
    // Orçamento mensal digitado pelo gestor.
    expect(screen.getByText('R$ 1.000')).toBeInTheDocument();
    // CPL realizado e ROI: campos que o hook já calculava e ninguém exibia.
    expect(await screen.findByText('R$ 1.500')).toBeInTheDocument();
    expect(screen.getByText('10.00x')).toBeInTheDocument();
    // Investimento total do período no cabeçalho.
    expect(screen.getByText('R$ 3.000')).toBeInTheDocument();
  });

  it('não cobra investimento de origem marcada como inativa', async () => {
    responder('from:lead_source_configs', {
      data: [
        {
          id: 'c1',
          source_name: 'inbound',
          monthly_budget: 1000,
          target_cpl: 100,
          is_active: false,
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
    });
    responder('from:sales', {
      data: [{ id: 's1', source: 'inbound', status: 'won', amount: 30000 }],
    });
    renderComQuery(<LeadSourceBudgetManager />);

    expect(await screen.findByText('Inativa')).toBeInTheDocument();
    // Canal pausado: zera o investimento do período (cabeçalho) e o CPL realizado
    // da linha — nenhum gasto é atribuído a ele.
    expect(screen.getAllByText('R$ 0')).toHaveLength(2);
    // Sem investimento cobrado não há ROI a exibir.
    expect(screen.queryByText('10.00x')).not.toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('grava a origem nova com orçamento e custo-alvo', async () => {
    responder('from:lead_source_configs', { data: [] });
    responder('from:sales', { data: [] });
    renderComQuery(<LeadSourceBudgetManager />);

    await userEvent.click(await screen.findByRole('button', { name: /Nova origem/ }));
    await userEvent.type(await screen.findByLabelText(/Orçamento mensal/), '5000');
    await userEvent.type(screen.getByLabelText(/Custo-alvo por lead/), '120');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => {
      const insert = chamadasDe('from:lead_source_configs')
        .map(c => operacao(c, 'insert'))
        .find(Boolean);
      // Com nada cadastrado, o diálogo abre já na primeira origem livre.
      expect(insert?.args[0]).toEqual({
        source_name: 'linkedin',
        monthly_budget: 5000,
        target_cpl: 120,
        is_active: true,
      });
    });
  });
});
