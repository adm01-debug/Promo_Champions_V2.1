import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { InsightCreateTaskModal } from './InsightCreateTaskModal';

// Radix Select usa estas APIs de ponteiro, ausentes no jsdom.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};
}

const mutateAsync = vi.fn(() => Promise.resolve());

vi.mock('@/hooks/win-loss/useInsightTaskCreation', () => ({
  useInsightTaskCreation: () => ({ mutateAsync, isPending: false }),
}));

vi.mock('@/hooks/win-loss/useWinLossData', () => ({
  useActiveSalespeople: () => ({ data: [] }),
}));

describe('InsightCreateTaskModal', () => {
  it('envia a prioridade escolhida no Select, não a derivada da severidade', async () => {
    render(
      <InsightCreateTaskModal
        open
        onOpenChange={() => {}}
        insightId="i1"
        insightTitle="Retomar conta perdida"
        severity="info"
      />
    );

    // Severidade "info" abre o Select em Baixa; o gestor escolhe Alta.
    const [, prioridade] = screen.getAllByRole('combobox');
    if (!prioridade) throw new Error('Select de prioridade não encontrado');
    await userEvent.click(prioridade);
    await userEvent.click(await screen.findByRole('option', { name: 'Alta' }));

    await userEvent.click(screen.getByRole('button', { name: 'Criar tarefa' }));

    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ insightId: 'i1', priority: 'high' })
    );
  });
});
