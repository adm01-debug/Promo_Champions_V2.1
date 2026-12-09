import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderComQuery } from '@/test/g3Render';
import { chamadasDe, limparFake, operacao, responder } from '@/test/g3SupabaseFake';
import type { PipelineStageConfig } from '@/hooks/usePipeline';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import { BulkSelectionBar } from './BulkSelectionControls';

// Radix Select usa estas APIs de ponteiro, ausentes no jsdom.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const stages: PipelineStageConfig[] = [
  { id: 'proposal', label: 'Proposta', color: 'bg-amber-500', probability: 50, order: 1 },
  {
    id: 'negotiation',
    label: 'Negociação',
    color: 'bg-blue-500',
    probability: 75,
    order: 2,
  },
];

const bulk = {
  selectionMode: true,
  selectedDealIds: new Set(['a', 'b']),
  aplicarTransferencia: vi.fn(),
  clearSelection: vi.fn(),
  isPending: false,
} as never;

describe('BulkSelectionBar — probabilidade da etapa (get_stage_probability)', () => {
  beforeEach(() => limparFake());

  it('mostra a probabilidade da etapa escolhida vinda da RPC', async () => {
    responder('rpc:get_stage_probability', { data: 0.75 });
    renderComQuery(<BulkSelectionBar currentStages={stages} bulk={bulk} />);

    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Negociação' }));

    expect(await screen.findByTestId('probabilidade-da-etapa')).toHaveTextContent('75%');
    await waitFor(() => {
      const rpc = chamadasDe('rpc:get_stage_probability')[0];
      expect(operacao(rpc, 'rpc')?.args[0]).toEqual({ p_stage: 'negotiation' });
    });
  });

  it('etapa sem probabilidade cadastrada não mostra o aviso', async () => {
    responder('rpc:get_stage_probability', { data: null });
    renderComQuery(<BulkSelectionBar currentStages={stages} bulk={bulk} />);

    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Proposta' }));

    await waitFor(() => expect(chamadasDe('rpc:get_stage_probability')).toHaveLength(1));
    expect(screen.queryByTestId('probabilidade-da-etapa')).toBeNull();
  });
});
