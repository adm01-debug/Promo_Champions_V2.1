import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderComQuery } from '@/test/g3Render';
import { chamadasDe, limparFake, operacao, responder } from '@/test/g3SupabaseFake';

vi.mock('@/integrations/supabase/client', async () => {
  const { fakeSupabase } = await import('@/test/g3SupabaseFake');
  return { supabase: fakeSupabase };
});

import { CustomerHealthV2Panel } from './CustomerHealthV2Panel';

// Radix Select usa estas APIs de ponteiro, ausentes no jsdom.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const contas = [
  { id: 'a1', name: 'Acme' },
  { id: 'a2', name: 'Beta' },
];

const saude = {
  account_id: 'a1',
  health_score: 28,
  ticket_factor: 60,
  nps_factor: 20,
  csat_factor: 40,
  usage_factor: 10,
  renewal_factor: 30,
  recommended_action: 'Reunião executiva urgente — risco de churn',
};

async function escolher(nome: string) {
  await userEvent.click(screen.getByRole('combobox', { name: 'Escolher conta' }));
  await userEvent.click(await screen.findByRole('option', { name: nome }));
}

describe('CustomerHealthV2Panel', () => {
  beforeEach(() => limparFake());

  it('sem contas mostra o vazio', () => {
    renderComQuery(<CustomerHealthV2Panel accounts={[]} />);
    expect(screen.getByText(/Nenhuma conta disponível/)).toBeInTheDocument();
  });

  it('calcula o health v2 da conta escolhida e mostra faixa, fatores e ação', async () => {
    responder('rpc:compute_customer_health_v2', { data: [saude] });
    renderComQuery(<CustomerHealthV2Panel accounts={contas} />);

    await escolher('Acme');

    const resultado = await screen.findByTestId('health-resultado');
    expect(within(resultado).getByText('28')).toBeInTheDocument();
    expect(within(resultado).getByText('Crítica')).toBeInTheDocument();
    expect(within(resultado).getByText(/Reunião executiva urgente/)).toBeInTheDocument();
    expect(within(resultado).getByText('Adoção')).toBeInTheDocument();
    const rpc = chamadasDe('rpc:compute_customer_health_v2')[0];
    expect(operacao(rpc, 'rpc')?.args[0]).toEqual({ _account_id: 'a1' });
  });

  it('mostra o erro do RPC', async () => {
    responder('rpc:compute_customer_health_v2', { error: { message: 'not_authorized' } });
    renderComQuery(<CustomerHealthV2Panel accounts={contas} />);

    await escolher('Beta');

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('not_authorized')
    );
  });
});
