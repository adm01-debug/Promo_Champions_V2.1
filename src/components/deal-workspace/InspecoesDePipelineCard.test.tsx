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
const papel = { isAdminOrManager: true };
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => papel }));
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import { InspecoesDePipelineCard } from './InspecoesDePipelineCard';

const inspecao = (id: string, amount: number, status: string, created_at: string) => ({
  id,
  sale_id: 's1',
  inspector_id: 'u1',
  status_at_inspection: status,
  amount_at_inspection: amount,
  forecast_category_at_inspection: 'commit',
  notes: `nota ${id}`,
  risk_signals: [{ id: 'r1' }],
  next_steps_agreed: ['Ligar na segunda'],
  created_at,
});

describe('InspecoesDePipelineCard', () => {
  beforeEach(() => {
    limparFake();
    papel.isAdminOrManager = true;
    responder('from:sales', {
      data: [
        { id: 's1', status: 'negotiation', amount: 9000, forecast_category: 'commit' },
      ],
    });
    responder('from:deal_risk_signals', { data: [] });
  });

  it('lista o histórico com snapshot, variação e próximos passos', async () => {
    responder('from:pipeline_inspections', {
      data: [
        inspecao('i2', 9000, 'negotiation', '2026-12-08T10:00:00Z'),
        inspecao('i1', 5000, 'proposal', '2026-12-01T10:00:00Z'),
      ],
    });
    renderComQuery(<InspecoesDePipelineCard saleId="s1" />);

    expect(await screen.findByText('nota i2')).toBeInTheDocument();
    expect(screen.getAllByText('Ligar na segunda')).toHaveLength(2);
    expect(screen.getByText(/mudou de etapa/)).toBeInTheDocument();
  });

  it('mostra o estado vazio', async () => {
    responder('from:pipeline_inspections', { data: [] });
    renderComQuery(<InspecoesDePipelineCard saleId="s1" />);

    expect(await screen.findByText(/Nenhuma inspeção registrada/)).toBeInTheDocument();
  });

  it('mostra o erro da consulta', async () => {
    responder('from:pipeline_inspections', { error: { message: 'falha' } });
    renderComQuery(<InspecoesDePipelineCard saleId="s1" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('falha');
  });

  it('registra a inspeção com o snapshot da venda lido do banco', async () => {
    responder('from:pipeline_inspections', { data: [] });
    renderComQuery(<InspecoesDePipelineCard saleId="s1" />);
    await screen.findByText(/Nenhuma inspeção registrada/);

    await userEvent.type(
      screen.getByLabelText(/Observações da revisão/),
      'Revisão semanal'
    );
    await userEvent.type(screen.getByLabelText(/Próximos passos/), '- Enviar proposta');
    await userEvent.click(screen.getByRole('button', { name: /registrar inspeção/i }));

    await waitFor(() => {
      const insert = chamadasDe('from:pipeline_inspections')
        .map(c => operacao(c, 'insert'))
        .find(Boolean);
      expect(insert?.args[0]).toMatchObject({
        sale_id: 's1',
        inspector_id: 'u1',
        status_at_inspection: 'negotiation',
        amount_at_inspection: 9000,
        forecast_category_at_inspection: 'commit',
        notes: 'Revisão semanal',
        next_steps_agreed: ['Enviar proposta'],
      });
    });
  });

  it('vendedor comum só vê o histórico, sem formulário', async () => {
    papel.isAdminOrManager = false;
    responder('from:pipeline_inspections', { data: [] });
    renderComQuery(<InspecoesDePipelineCard saleId="s1" />);

    expect(
      await screen.findByText(/Somente admin ou gestor registra/)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /registrar inspeção/i })).toBeNull();
  });
});
