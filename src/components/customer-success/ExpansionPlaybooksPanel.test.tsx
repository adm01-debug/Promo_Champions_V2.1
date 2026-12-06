import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ExpansionPlaybooksPanel } from './ExpansionPlaybooksPanel';

// Radix Select/Dialog dependem de APIs de ponteiro que o jsdom nao implementa.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const lista: { data: unknown; isLoading: boolean; error: unknown } = {
  data: [],
  isLoading: false,
  error: null,
};
const salvarMutate = vi.fn();
const alternarMutate = vi.fn();
const excluirMutate = vi.fn();

vi.mock('@/hooks/customer-success/useExpansionPlaybooks', async () => {
  const real = await vi.importActual<
    typeof import('@/hooks/customer-success/useExpansionPlaybooks')
  >('@/hooks/customer-success/useExpansionPlaybooks');
  return {
    ...real,
    useExpansionPlaybooks: () => lista,
    useAccountTiers: () => ({ data: ['enterprise', 'mid_market'] }),
    useSavePlaybook: () => ({ mutate: salvarMutate, isPending: false }),
    useTogglePlaybook: () => ({ mutate: alternarMutate, isPending: false }),
    useDeletePlaybook: () => ({ mutate: excluirMutate, isPending: false }),
  };
});

const PLAYBOOK = {
  id: 'p1',
  name: 'Contas premium',
  description: null,
  trigger_type: 'tier',
  trigger_config: { tiers: ['enterprise'] },
  recommended_action: 'Ligar oferecendo o combo',
  expansion_type: 'upsell',
  is_active: true,
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
};

describe('ExpansionPlaybooksPanel', () => {
  it('avisa que sem playbook a detecção não cria oportunidade', () => {
    lista.data = [];
    lista.error = null;

    render(<ExpansionPlaybooksPanel />);

    expect(screen.getByText(/não cria nenhuma oportunidade/i)).toBeInTheDocument();
  });

  it('lista o playbook com o gatilho em português e a ação sugerida', () => {
    lista.data = [PLAYBOOK];
    lista.error = null;

    render(<ExpansionPlaybooksPanel />);

    expect(screen.getByText('Contas premium')).toBeInTheDocument();
    expect(
      screen.getByText(/Faixa da conta \(tier\) · Faixas: enterprise/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Ligar oferecendo o combo/)).toBeInTheDocument();
  });

  it('marca o playbook cujo gatilho o detector não avalia', () => {
    lista.data = [{ ...PLAYBOOK, trigger_type: 'nps' }];
    lista.error = null;

    render(<ExpansionPlaybooksPanel />);

    expect(screen.getByText(/nunca dispara/i)).toBeInTheDocument();
  });

  it('desativa pelo switch da linha', async () => {
    lista.data = [PLAYBOOK];
    lista.error = null;
    alternarMutate.mockClear();

    render(<ExpansionPlaybooksPanel />);
    await userEvent.click(screen.getByRole('switch', { name: /ativar contas premium/i }));

    expect(alternarMutate).toHaveBeenCalledWith({ id: 'p1', isActive: false });
  });

  it('cria playbook com o trigger_config no formato que o detector lê', async () => {
    lista.data = [];
    lista.error = null;
    salvarMutate.mockClear();

    render(<ExpansionPlaybooksPanel />);
    await userEvent.click(screen.getByRole('button', { name: /novo playbook/i }));
    await userEvent.type(screen.getByLabelText('Nome'), 'Saúde alta');
    await userEvent.clear(screen.getByLabelText(/nota de saúde mínima/i));
    await userEvent.type(screen.getByLabelText(/nota de saúde mínima/i), '80');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(salvarMutate).toHaveBeenCalledTimes(1);
    const [args] = salvarMutate.mock.calls[0] as [
      { id?: string; input: Record<string, unknown> },
    ];
    expect(args.id).toBeUndefined();
    expect(args.input).toMatchObject({
      name: 'Saúde alta',
      trigger_type: 'health_score',
      trigger_config: { min_score: 80 },
      expansion_type: 'upsell',
      is_active: true,
    });
  });

  it('pede confirmação antes de excluir', async () => {
    lista.data = [PLAYBOOK];
    lista.error = null;
    excluirMutate.mockClear();

    render(<ExpansionPlaybooksPanel />);
    await userEvent.click(
      screen.getByRole('button', { name: /excluir contas premium/i })
    );

    expect(screen.getByText(/Não tem volta/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(excluirMutate).toHaveBeenCalledWith('p1');
  });

  it('mostra o erro de carregamento', () => {
    lista.error = new Error('permission denied');

    render(<ExpansionPlaybooksPanel />);

    expect(screen.getByText(/permission denied/)).toBeInTheDocument();
    lista.error = null;
  });
});
