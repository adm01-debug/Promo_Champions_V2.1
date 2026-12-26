import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/sequences/useSequenceEnrollments', () => ({
  useSequenceEnrollments: () => ({
    data: undefined,
    isLoading: false,
    isError: true,
    refetch: vi.fn(),
  }),
}));

import { SequenceEnrollmentsDrawer } from './SequenceEnrollmentsDrawer';

describe('SequenceEnrollmentsDrawer', () => {
  it('mostra erro, e não "nenhum inscrito", quando a consulta falha', async () => {
    render(<SequenceEnrollmentsDrawer open onOpenChange={vi.fn()} sequenceId="s1" />);
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Não foi possível carregar os inscritos'
    );
    expect(screen.queryByText('Nenhum contato inscrito ainda')).toBeNull();
  });
});
