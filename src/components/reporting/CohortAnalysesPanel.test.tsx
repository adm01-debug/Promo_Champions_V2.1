import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderComQuery } from '@/test/g3Render';
import { chamadasDe, limparFake, operacao, responder } from '@/test/g3SupabaseFake';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' }, salesperson: { id: 'sp1' } }),
}));
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import { CohortAnalysesPanel } from './CohortAnalysesPanel';

const analise = {
  id: 'a1',
  owner_id: 'u1',
  name: 'Retenção 2026',
  description: 'Clientes novos',
  cohort_field: 'first_completed_sale',
  metric_field: 'active_customers',
  period_type: 'month',
  config: { periods: 6 },
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

describe('CohortAnalysesPanel', () => {
  beforeEach(() => limparFake());

  it('lista as análises salvas', async () => {
    responder('from:cohort_analyses', { data: [analise] });
    renderComQuery(<CohortAnalysesPanel />);

    expect(await screen.findByText('Retenção 2026')).toBeInTheDocument();
    expect(screen.getByText(/Mês · 6 períodos/)).toBeInTheDocument();
  });

  it('mostra o estado vazio', async () => {
    responder('from:cohort_analyses', { data: [] });
    renderComQuery(<CohortAnalysesPanel />);

    expect(await screen.findByText(/Nenhuma análise salva/)).toBeInTheDocument();
  });

  it('mostra o erro da consulta', async () => {
    responder('from:cohort_analyses', { error: { message: 'rls negou' } });
    renderComQuery(<CohortAnalysesPanel />);

    expect(await screen.findByRole('alert')).toHaveTextContent('rls negou');
  });

  it('abre a análise chamando compute_cohort_retention e monta a matriz', async () => {
    responder('from:cohort_analyses', { data: [analise] });
    responder('rpc:compute_cohort_retention', {
      data: [
        {
          cohort_period: '2026-10-01',
          period_offset: 0,
          customers: 10,
          retention_pct: 100,
        },
        {
          cohort_period: '2026-10-01',
          period_offset: 1,
          customers: 4,
          retention_pct: 40,
        },
      ],
    });
    renderComQuery(<CohortAnalysesPanel />);

    await userEvent.click(await screen.findByRole('button', { name: 'Abrir' }));

    expect(await screen.findByText('2026-10-01')).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
    const rpc = chamadasDe('rpc:compute_cohort_retention')[0];
    expect(operacao(rpc, 'rpc')?.args[0]).toEqual({ _cohort_id: 'a1', _periods: 6 });
  });

  it('avisa quando o RPC falha', async () => {
    responder('from:cohort_analyses', { data: [analise] });
    responder('rpc:compute_cohort_retention', {
      error: { message: 'Cohort não encontrado ou sem permissão' },
    });
    renderComQuery(<CohortAnalysesPanel />);

    await userEvent.click(await screen.findByRole('button', { name: 'Abrir' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('sem permissão');
  });

  it('salva uma análise nova com os descritores fixos e config.periods', async () => {
    responder('from:cohort_analyses', { data: [] });
    renderComQuery(<CohortAnalysesPanel />);
    await screen.findByText(/Nenhuma análise salva/);

    await userEvent.type(screen.getByLabelText('Nome da análise'), 'Coorte Q4');
    await userEvent.click(screen.getByRole('button', { name: /salvar análise/i }));

    await waitFor(() => {
      const insert = chamadasDe('from:cohort_analyses')
        .map(c => operacao(c, 'insert'))
        .find(Boolean);
      expect(insert?.args[0]).toMatchObject({
        owner_id: 'u1',
        name: 'Coorte Q4',
        cohort_field: 'first_completed_sale',
        metric_field: 'active_customers',
        period_type: 'month',
        config: { periods: 12 },
      });
    });
  });
});
