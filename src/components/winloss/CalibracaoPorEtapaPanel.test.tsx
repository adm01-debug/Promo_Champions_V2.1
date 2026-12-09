import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderComQuery } from '@/test/g3Render';
import { chamadasDe, limparFake, operacao, responder } from '@/test/g3SupabaseFake';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});
const papel = { isAdminOrManager: true };
vi.mock('@/hooks/useUserRoles', () => ({ useUserRoles: () => papel }));
vi.mock('@/lib/stageProbabilities', () => ({
  fetchStageProbabilities: () => Promise.resolve({ proposal: 0.5, won: 1, lost: 0 }),
}));
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import { CalibracaoPorEtapaPanel } from './CalibracaoPorEtapaPanel';

const faixa = {
  id: 'f1',
  stage: 'proposal',
  segment: 'all',
  bucket_min: 40,
  bucket_max: 60,
  actual_win_rate: 30,
  sample_size: 20,
  computed_at: '2026-12-09T00:00:00Z',
};

const deal = {
  id: 'd1',
  sale_id: 's1',
  stage: 'proposal',
  segment: 'all',
  owner_id: 'o1',
  declared_probability: 50,
  historical_win_rate: 30,
  calibrated_probability: 36.7,
  calibration_delta: -13.3,
  confidence: 'medium',
  flag: 'overconfident',
  sample_size: 20,
  computed_at: '2026-12-09T00:00:00Z',
  sales: { client_name: 'Acme Ltda', product_name: 'Canetas', amount: 12000 },
};

describe('CalibracaoPorEtapaPanel', () => {
  beforeEach(() => {
    limparFake();
    papel.isAdminOrManager = true;
  });

  it('mostra faixas, desvio por negócio, flag e confiança', async () => {
    responder('from:win_calibration_buckets', { data: [faixa] });
    responder('from:win_probability_deal_calibrations', { data: [deal] });
    renderComQuery(<CalibracaoPorEtapaPanel />);

    expect(await screen.findByText('Acme Ltda')).toBeInTheDocument();
    expect(screen.getAllByText('Otimista demais').length).toBeGreaterThan(0);
    expect(screen.getByText('-13.3 pp')).toBeInTheDocument();
    expect(screen.getByText('Média')).toBeInTheDocument();
    expect(screen.getByText('40–60%')).toBeInTheDocument();
  });

  it('mostra estado vazio com a instrução certa para cada papel', async () => {
    responder('from:win_calibration_buckets', { data: [] });
    responder('from:win_probability_deal_calibrations', { data: [] });
    renderComQuery(<CalibracaoPorEtapaPanel />);
    expect(await screen.findByText(/Use “Recalcular calibração”/)).toBeInTheDocument();
  });

  it('vendedor comum não vê o botão de recalcular', async () => {
    papel.isAdminOrManager = false;
    responder('from:win_calibration_buckets', { data: [] });
    responder('from:win_probability_deal_calibrations', { data: [] });
    renderComQuery(<CalibracaoPorEtapaPanel />);

    expect(
      await screen.findByText(/Um admin ou gestor precisa gerá-la/)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /recalcular/i })).toBeNull();
  });

  it('mostra o erro da consulta', async () => {
    responder('from:win_calibration_buckets', { error: { message: 'sem permissão' } });
    responder('from:win_probability_deal_calibrations', { data: [] });
    renderComQuery(<CalibracaoPorEtapaPanel />);

    expect(await screen.findByRole('alert')).toHaveTextContent('sem permissão');
  });

  it('recalcular grava faixas e calibrações a partir do histórico', async () => {
    responder('from:win_calibration_buckets', { data: [] });
    responder('from:win_probability_deal_calibrations', { data: [] });
    responder('from:sales', {
      data: [
        { id: 'g1', status: 'won', segment: null, salesperson_id: 'o1' },
        { id: 'p1', status: 'lost', segment: null, salesperson_id: 'o1' },
        { id: 'a1', status: 'proposal', segment: null, salesperson_id: 'o1' },
      ],
    });
    responder('from:deal_stage_history', {
      data: [
        { sale_id: 'g1', stage: 'proposal' },
        { sale_id: 'p1', stage: 'proposal' },
      ],
    });
    renderComQuery(<CalibracaoPorEtapaPanel />);

    await userEvent.click(
      await screen.findByRole('button', { name: /recalcular calibração/i })
    );

    await waitFor(() => {
      const faixas = chamadasDe('from:win_calibration_buckets')
        .map(c => operacao(c, 'upsert'))
        .find(Boolean);
      expect(faixas?.args[0]).toEqual([
        expect.objectContaining({
          stage: 'proposal',
          segment: 'all',
          actual_win_rate: 50,
          sample_size: 2,
        }),
      ]);
      expect(faixas?.args[1]).toEqual({ onConflict: 'stage,segment,bucket_min' });

      const deals = chamadasDe('from:win_probability_deal_calibrations')
        .map(c => operacao(c, 'upsert'))
        .find(Boolean);
      expect(deals?.args[0]).toEqual([
        expect.objectContaining({
          sale_id: 'a1',
          declared_probability: 50,
          flag: 'aligned',
        }),
      ]);
    });
  });
});
