import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ mutate: vi.fn() }));

vi.mock('@/hooks/gamification/useIncrementGoalProgress', async () => {
  const real = await vi.importActual<
    typeof import('@/hooks/gamification/useIncrementGoalProgress')
  >('@/hooks/gamification/useIncrementGoalProgress');
  return {
    AVANCO_MINIMO: real.AVANCO_MINIMO,
    AVANCO_MAXIMO: real.AVANCO_MAXIMO,
    avancoValido: real.avancoValido,
    useIncrementGoalProgress: () => ({ mutate: mocks.mutate, isPending: false }),
  };
});

async function abrir() {
  const { RegistrarAvancoMetaDialog } = await import('./RegistrarAvancoMetaDialog');
  render(
    <RegistrarAvancoMetaDialog
      goalId="meta-1"
      rotuloDaMeta="Ligações"
      progressoAtual={10}
      alvo={50}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: /Registrar avanço em Ligações/i }));
}

describe('RegistrarAvancoMetaDialog', () => {
  beforeEach(() => mocks.mutate.mockReset());

  it('abre com avanço 1 e mostra o progresso previsto', async () => {
    await abrir();
    expect(screen.getByLabelText('Avanço')).toHaveValue(1);
    expect(screen.getByText(/10 → 11 de 50/)).toBeInTheDocument();
  });

  it('recusa avanço acima de 100', async () => {
    await abrir();
    fireEvent.change(screen.getByLabelText('Avanço'), { target: { value: '101' } });
    expect(screen.getByText(/número inteiro de 1 a 100/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar' })).toBeDisabled();
  });

  it('recusa zero', async () => {
    await abrir();
    fireEvent.change(screen.getByLabelText('Avanço'), { target: { value: '0' } });
    expect(screen.getByRole('button', { name: 'Registrar' })).toBeDisabled();
  });

  it('registra o avanço informado', async () => {
    await abrir();
    fireEvent.change(screen.getByLabelText('Avanço'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    expect(mocks.mutate).toHaveBeenCalledWith(
      { goalId: 'meta-1', avanco: 5 },
      expect.objectContaining({ onSuccess: expect.any(Function) })
    );
  });
});
