import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { LossCoachingPanel } from './LossCoachingPanel';

const roles = { isAdminOrManager: true };
const lost: { data: unknown; isLoading: boolean; error: unknown } = {
  data: [],
  isLoading: false,
  error: null,
};
const mutate = vi.fn();

vi.mock('@/hooks/useUserRoles', () => ({
  useUserRoles: () => roles,
}));

vi.mock('@/hooks/win-loss/useLossCoaching', () => ({
  useLostAnalyses: () => lost,
  useGenerateLossCoaching: () => ({ mutate, isPending: false }),
}));

const PERDA = {
  id: 'a1',
  sale_id: 's1',
  analyzed_at: '2026-12-01T10:00:00.000Z',
  primary_reason: 'Preço acima do concorrente',
  competitor: 'Rival SA',
  lost_stage: 'negotiation',
  amount: 48000,
  client_name: 'Cliente A',
  product_name: 'Caneca',
  salesperson_id: 'v1',
  salesperson_name: 'Ana Vendedora',
};

describe('LossCoachingPanel', () => {
  it('mostra estado vazio quando não há perda analisada', () => {
    roles.isAdminOrManager = true;
    lost.data = [];

    render(<LossCoachingPanel />);

    expect(screen.getByText(/nenhuma perda analisada/i)).toBeInTheDocument();
  });

  it('esconde o botão de quem não é admin nem gestor', () => {
    roles.isAdminOrManager = false;
    lost.data = [PERDA];

    render(<LossCoachingPanel />);

    expect(screen.getByText('Cliente A')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /gerar lições do coach/i })).toBeNull();
    expect(screen.getByText(/somente admin ou gestor/i)).toBeInTheDocument();
  });

  it('dispara a geração com a análise e o vendedor da venda', async () => {
    roles.isAdminOrManager = true;
    lost.data = [PERDA];
    mutate.mockClear();

    render(<LossCoachingPanel />);
    await userEvent.click(screen.getByRole('button', { name: /gerar lições do coach/i }));

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0]?.[0]).toEqual({
      analysisId: 'a1',
      salespersonId: 'v1',
    });
  });
});
