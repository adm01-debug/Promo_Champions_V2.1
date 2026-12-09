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

import { QualificacaoMqlCard } from './QualificacaoMqlCard';

const qualificacao = {
  id: 'q1',
  sale_id: 's1',
  qualified_by: 'sp1',
  budget_range: 'R$ 50 mil',
  authority_level: 'Diretor',
  need_urgency: 'Alta',
  timeline: 'Q1',
  pain_points: ['Prazo'],
  competitors: [],
  decision_process: null,
  qualification_status: 'qualified',
  unqualified_reason: null,
  nurture_reason: null,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: null,
};

describe('QualificacaoMqlCard', () => {
  beforeEach(() => limparFake());

  it('carrega a qualificação existente e mostra o BANT', async () => {
    responder('from:mql_qualifications', { data: [qualificacao] });
    renderComQuery(<QualificacaoMqlCard saleId="s1" />);

    await waitFor(() => expect(screen.getByLabelText(/Budget/)).toHaveValue('R$ 50 mil'));
    expect(screen.getByText('BANT 4/4')).toBeInTheDocument();
  });

  it('sem registro avisa que o negócio não foi qualificado', async () => {
    responder('from:mql_qualifications', { data: [] });
    renderComQuery(<QualificacaoMqlCard saleId="s1" />);

    expect(await screen.findByText(/ainda não foi qualificado/)).toBeInTheDocument();
    expect(screen.getByText('BANT 0/4')).toBeInTheDocument();
  });

  it('mostra o erro da consulta', async () => {
    responder('from:mql_qualifications', { error: { message: 'falhou' } });
    renderComQuery(<QualificacaoMqlCard saleId="s1" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('falhou');
  });

  it('cria a qualificação com qualified_by do vendedor logado', async () => {
    responder('from:mql_qualifications', { data: [] });
    renderComQuery(<QualificacaoMqlCard saleId="s1" />);
    await screen.findByText(/ainda não foi qualificado/);

    await userEvent.type(screen.getByLabelText(/Budget/), 'R$ 10 mil');
    await userEvent.click(screen.getByRole('button', { name: /salvar qualificação/i }));

    await waitFor(() => {
      const insert = chamadasDe('from:mql_qualifications')
        .map(c => operacao(c, 'insert'))
        .find(Boolean);
      expect(insert?.args[0]).toMatchObject({
        sale_id: 's1',
        qualified_by: 'sp1',
        budget_range: 'R$ 10 mil',
        qualification_status: 'pending',
      });
    });
  });
});
