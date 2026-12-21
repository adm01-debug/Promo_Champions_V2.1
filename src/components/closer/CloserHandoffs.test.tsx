import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderComQuery } from '@/test/g3Render';
import { limparFake, responder } from '@/test/g3SupabaseFake';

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

import { CloserHandoffs } from './CloserHandoffs';

function montarHandoff(enrichmentData: unknown) {
  responder('from:salespeople', { data: [{ id: 'sp1' }] });
  responder('from:sales', {
    data: [
      {
        id: 's1',
        client_name: 'Cliente Alfa',
        updated_at: '2026-12-18T10:00:00.000Z',
        enrichment_data: enrichmentData,
        salespeople: { name: 'SDR Bia' },
      },
    ],
  });
  renderComQuery(<CloserHandoffs />);
}

describe('CloserHandoffs', () => {
  beforeEach(() => limparFake());

  it('mostra o BANT inteiro que o SDR gravou no handoff', async () => {
    montarHandoff({
      budget: 'high',
      authority: 'decision_maker',
      timing: 'urgent',
      pains: 'Atraso na entrega',
      qualification_date: '2026-12-18T09:00:00.000Z',
    });

    expect(await screen.findByText('Cliente Alfa')).toBeInTheDocument();
    expect(screen.getByText('Alto (> R$ 20k)')).toBeInTheDocument();
    expect(screen.getByText('Tomador de Decisão')).toBeInTheDocument();
    expect(screen.getByText('Imediato (1 mês)')).toBeInTheDocument();
    expect(screen.getByText(/Atraso na entrega/)).toBeInTheDocument();
  });

  it('sem qualificação não inventa rótulo de BANT', async () => {
    montarHandoff(null);

    expect(await screen.findByText('Cliente Alfa')).toBeInTheDocument();
    expect(screen.queryByText('Orçamento:')).not.toBeInTheDocument();
    expect(screen.queryByText('Autoridade:')).not.toBeInTheDocument();
  });
});
