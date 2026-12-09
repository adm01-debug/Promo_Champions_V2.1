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
vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => ({ isAdminOrManager: true }),
}));
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import { DealWorkspaceSelector } from './DealWorkspaceSelector';

const negocio = {
  id: 's1',
  client_name: 'Acme Ltda',
  product_name: 'Canetas',
  amount: 12000,
  status: 'proposal',
  forecast_category: 'commit',
  salesperson_id: 'sp1',
  client_id: 'c1',
  updated_at: '2026-12-08T10:00:00Z',
};

describe('DealWorkspaceSelector', () => {
  beforeEach(() => limparFake());

  it('sem negócio escolhido pede a escolha', async () => {
    responder('from:sales', { data: [negocio] });
    renderComQuery(<DealWorkspaceSelector saleId={null} onSelect={vi.fn()} />);

    expect(await screen.findByText(/Escolha um negócio para ver/)).toBeInTheDocument();
  });

  it('com negócio escolhido abre o workspace com as cinco abas', async () => {
    responder('from:sales', { data: [negocio] });
    responder('from:buying_committee', { data: [] });
    renderComQuery(<DealWorkspaceSelector saleId="s1" onSelect={vi.fn()} />);

    expect(await screen.findByRole('heading', { name: 'Acme Ltda' })).toBeInTheDocument();
    for (const aba of [
      /Comitê de compra/,
      /Qualificação MQL/,
      /Inspeções/,
      /Sinais de risco/,
      /Insights de IA/,
    ]) {
      expect(screen.getByRole('tab', { name: aba })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: /reindexar busca/i })).toBeInTheDocument();
  });

  it('mostra vazio quando não há negócios', async () => {
    responder('from:sales', { data: [] });
    renderComQuery(<DealWorkspaceSelector saleId={null} onSelect={vi.fn()} />);

    expect(await screen.findByText(/Nenhum negócio disponível/)).toBeInTheDocument();
  });

  it('mostra o erro da listagem', async () => {
    responder('from:sales', { error: { message: 'timeout' } });
    renderComQuery(<DealWorkspaceSelector saleId={null} onSelect={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('timeout');
  });
});
