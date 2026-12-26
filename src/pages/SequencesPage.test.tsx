import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sequencias = vi.hoisted(() => ({
  atual: {} as Record<string, unknown>,
}));

vi.mock('react-helmet-async', () => ({ Helmet: () => null }));
vi.mock('@/hooks/sequences/useSequences', () => ({
  useSequences: () => sequencias.atual,
  useCreateSequence: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useUpdateSequence: () => ({ mutate: vi.fn() }),
  useDeleteSequence: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('@/hooks/sequences/useEnrollContacts', () => ({
  useTriggerSequenceRunner: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('@/components/sequences/SequenceBuilder', () => ({
  SequenceBuilder: () => null,
}));
vi.mock('@/components/sequences/SequenceEnrollmentsDrawer', () => ({
  SequenceEnrollmentsDrawer: () => null,
}));
vi.mock('@/components/sequences/EnrollContactsDialog', () => ({
  EnrollContactsDialog: () => null,
}));
vi.mock('@/components/sequences/ABTestPanel', () => ({ ABTestPanel: () => null }));

import SequencesPage from './SequencesPage';

describe('SequencesPage', () => {
  const refetch = vi.fn();

  beforeEach(() => {
    refetch.mockReset();
    sequencias.atual = { data: [], isLoading: false, isError: false, refetch };
  });

  it('mostra o estado vazio quando não há sequências', () => {
    render(<SequencesPage />);
    expect(screen.getByText('Nenhuma sequência ainda')).toBeTruthy();
  });

  it('mostra erro com nova tentativa em vez de lista vazia', async () => {
    sequencias.atual = { data: undefined, isLoading: false, isError: true, refetch };
    render(<SequencesPage />);
    expect(screen.getByRole('alert').textContent).toContain(
      'Não foi possível carregar as sequências'
    );
    expect(screen.queryByText('Nenhuma sequência ainda')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
