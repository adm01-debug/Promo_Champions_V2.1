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

import { SinaisDeRiscoCard } from './SinaisDeRiscoCard';

const sinal = {
  id: 'r1',
  sale_id: 's1',
  signal_type: 'stagnation',
  severity: 'high',
  description: 'Estagnação: sem atualização há 14 dias',
  detected_at: '2026-12-05T10:00:00Z',
  resolved_at: null,
  resolved_by: null,
  metadata: {},
};

const rpcDeRisco = {
  score: 55,
  level: 'medium',
  positive_indicators: 0,
  updated_at: '2026-12-09T10:00:00Z',
  signals: [
    {
      type: 'risk',
      message: 'Single-threaded: Apenas um contato mapeado no comitê.',
      impact: 30,
    },
    { type: 'risk', message: 'Estagnação: Sem atualizações há 14 dias.', impact: 20 },
  ],
};

describe('SinaisDeRiscoCard', () => {
  beforeEach(() => limparFake());

  it('lista os sinais com tipo e severidade', async () => {
    responder('from:deal_risk_signals', { data: [sinal] });
    renderComQuery(<SinaisDeRiscoCard saleId="s1" />);

    expect(await screen.findByText('Estagnação')).toBeInTheDocument();
    expect(screen.getByText('Alta')).toBeInTheDocument();
  });

  it('mostra o estado vazio', async () => {
    responder('from:deal_risk_signals', { data: [] });
    renderComQuery(<SinaisDeRiscoCard saleId="s1" />);

    expect(
      await screen.findByText(/Nenhum sinal de risco registrado/)
    ).toBeInTheDocument();
  });

  it('mostra o erro da consulta', async () => {
    responder('from:deal_risk_signals', { error: { message: 'sem acesso' } });
    renderComQuery(<SinaisDeRiscoCard saleId="s1" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('sem acesso');
  });

  it('calcula o risco pela RPC e grava só o sinal que ainda não está aberto', async () => {
    responder('from:deal_risk_signals', { data: [sinal] });
    responder('rpc:calculate_deal_risk_score', { data: rpcDeRisco });
    renderComQuery(<SinaisDeRiscoCard saleId="s1" />);
    await screen.findByText('Estagnação');

    await userEvent.click(screen.getByRole('button', { name: /calcular risco/i }));

    expect(await screen.findByTestId('resultado-risco')).toHaveTextContent('55/100');
    const rpc = chamadasDe('rpc:calculate_deal_risk_score')[0];
    expect(operacao(rpc, 'rpc')?.args[0]).toEqual({ p_sale_id: 's1' });

    const insert = chamadasDe('from:deal_risk_signals')
      .map(c => operacao(c, 'insert'))
      .find(Boolean);
    const gravados = insert?.args[0] as Array<{ signal_type: string }>;
    expect(gravados.map(g => g.signal_type)).toEqual(['single_threaded']);
  });

  it('avisa quando a RPC falha', async () => {
    responder('from:deal_risk_signals', { data: [] });
    responder('rpc:calculate_deal_risk_score', { error: { message: 'not_authorized' } });
    renderComQuery(<SinaisDeRiscoCard saleId="s1" />);
    await screen.findByText(/Nenhum sinal de risco registrado/);

    await userEvent.click(screen.getByRole('button', { name: /calcular risco/i }));

    const { toast } = await import('sonner');
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('not_authorized'))
    );
  });

  it('resolve um sinal aberto gravando resolved_at e resolved_by', async () => {
    responder('from:deal_risk_signals', { data: [sinal] });
    renderComQuery(<SinaisDeRiscoCard saleId="s1" />);

    await userEvent.click(await screen.findByRole('button', { name: /resolver sinal/i }));

    await waitFor(() => {
      const update = chamadasDe('from:deal_risk_signals')
        .map(c => operacao(c, 'update'))
        .find(Boolean);
      expect(update?.args[0]).toMatchObject({ resolved_by: 'sp1' });
      expect((update?.args[0] as { resolved_at: string }).resolved_at).toMatch(/^\d{4}-/);
    });
  });
});
