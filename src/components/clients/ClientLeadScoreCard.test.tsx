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
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import { ClientLeadScoreCard } from './ClientLeadScoreCard';

describe('ClientLeadScoreCard', () => {
  beforeEach(() => {
    limparFake();
    papel.isAdminOrManager = true;
  });

  it('mostra o score e recalcula pelo RPC update_lead_score', async () => {
    responder('from:clients', { data: [{ id: 'c1', lead_score: 45 }] });
    renderComQuery(<ClientLeadScoreCard clientName="Acme" />);

    expect(await screen.findByTestId('lead-score-valor')).toHaveTextContent('45');
    await userEvent.click(screen.getByRole('button', { name: /recalcular score/i }));

    await waitFor(() => {
      const rpc = chamadasDe('rpc:update_lead_score')[0];
      expect(operacao(rpc, 'rpc')?.args[0]).toEqual({ client_id: 'c1' });
    });
  });

  it('cliente sem cadastro não oferece recalcular', async () => {
    responder('from:clients', { data: [] });
    renderComQuery(<ClientLeadScoreCard clientName="Fantasma" />);

    expect(await screen.findByText(/sem cadastro vinculado/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /recalcular score/i })).toBeNull();
  });

  it('mostra o erro da consulta', async () => {
    responder('from:clients', { error: { message: 'falhou' } });
    renderComQuery(<ClientLeadScoreCard clientName="Acme" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('falhou');
  });

  it('avisa quando o RPC nega o recálculo', async () => {
    responder('from:clients', { data: [{ id: 'c1', lead_score: null }] });
    responder('rpc:update_lead_score', { error: { message: 'Not authorized' } });
    renderComQuery(<ClientLeadScoreCard clientName="Acme" />);

    await userEvent.click(
      await screen.findByRole('button', { name: /recalcular score/i })
    );

    const { toast } = await import('sonner');
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('Not authorized'))
    );
  });
});
