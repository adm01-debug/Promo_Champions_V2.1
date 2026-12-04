import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const ActivityLogForm = vi.fn((_props: { defaultActivityType?: string }) => null);

vi.mock('@/components/activities/ActivityLogForm', () => ({
  ActivityLogForm: (props: { defaultActivityType?: string }) => ActivityLogForm(props),
}));

const { SDRCommandBar } = await import('./SDRCommandBar');

const wrap = () => (
  <MemoryRouter>
    <SDRCommandBar />
  </MemoryRouter>
);

describe('SDRCommandBar', () => {
  it('abre o formulario de registro com o tipo do botao clicado', async () => {
    render(wrap());

    expect(ActivityLogForm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /log call/i }));

    expect(ActivityLogForm).toHaveBeenCalledWith(
      expect.objectContaining({ defaultActivityType: 'call' })
    );
  });

  it('usa tipos distintos para email e social', async () => {
    render(wrap());

    await userEvent.click(screen.getByRole('button', { name: /log email/i }));
    expect(ActivityLogForm).toHaveBeenCalledWith(
      expect.objectContaining({ defaultActivityType: 'email' })
    );

    await userEvent.keyboard('{Escape}');
    ActivityLogForm.mockClear();
    await userEvent.click(screen.getByRole('button', { name: /log social/i }));
    expect(ActivityLogForm).toHaveBeenCalledWith(
      expect.objectContaining({ defaultActivityType: 'linkedin' })
    );
  });

  it('nao abre o formulario sem clique', () => {
    render(wrap());
    expect(ActivityLogForm).not.toHaveBeenCalled();
  });
});
