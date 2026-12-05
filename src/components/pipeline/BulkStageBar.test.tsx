import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BulkStageBar } from './BulkStageBar';
import type { PipelineStageConfig } from '@/hooks/usePipeline';

const stages = [
  { id: 'lead', label: 'Lead', color: 'bg-blue-500', probability: 10, order: 1 },
  {
    id: 'proposal',
    label: 'Proposta',
    color: 'bg-amber-500',
    probability: 50,
    order: 2,
  },
] as unknown as PipelineStageConfig[];

describe('BulkStageBar', () => {
  it('não renderiza nada sem seleção', () => {
    const { container } = render(
      <BulkStageBar
        selectedCount={0}
        stages={stages}
        isPending={false}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('mostra a contagem e desabilita o mover sem etapa escolhida', () => {
    render(
      <BulkStageBar
        selectedCount={3}
        stages={stages}
        isPending={false}
        onApply={vi.fn()}
        onClear={vi.fn()}
      />
    );

    expect(screen.getByText(/3 vendas selecionadas/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /mover selecionadas/i })
    ).toBeDisabled();
  });

  it('dispara limpar seleção', () => {
    const onClear = vi.fn();
    render(
      <BulkStageBar
        selectedCount={2}
        stages={stages}
        isPending={false}
        onApply={vi.fn()}
        onClear={onClear}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /limpar seleção/i }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('bloqueia o envio enquanto salva', () => {
    render(
      <BulkStageBar
        selectedCount={2}
        stages={stages}
        isPending
        onApply={vi.fn()}
        onClear={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /movendo/i })).toBeDisabled();
  });
});