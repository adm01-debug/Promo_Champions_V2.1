import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { describe, expect, it, vi } from 'vitest';

import OnboardingTracking from './OnboardingTracking';

const journeys: { data: unknown; isLoading: boolean; error: unknown } = {
  data: [],
  isLoading: false,
  error: null,
};
const startMutate = vi.fn();
const toggleMutate = vi.fn();

vi.mock('@/hooks/customer-success/useOnboardingJourneys', () => ({
  useOnboardingJourneys: () => journeys,
  useStartOnboarding: () => ({ mutate: startMutate, isPending: false }),
  useToggleOnboardingStep: () => ({ mutate: toggleMutate, isPending: false }),
}));

vi.mock('@/hooks/abm/useAccounts', () => ({
  useAccounts: () => ({ data: [{ id: 'acc1', name: 'Conta Alpha' }] }),
}));

const JORNADA = {
  id: 'j1',
  account_id: 'acc2',
  account_name: 'Conta Beta',
  status: 'in_progress' as const,
  template_key: 'standard',
  started_at: '2026-12-01T00:00:00.000Z',
  completed_at: null,
  progress: 50,
  steps: [
    {
      id: 'st1',
      title: 'Kickoff realizado',
      description: null,
      status: 'completed',
      order_index: 0,
      due_date: null,
      completed_at: '2026-12-02T00:00:00.000Z',
      completed: true,
    },
    {
      id: 'st2',
      title: 'Acessos enviados',
      description: null,
      status: 'pending',
      order_index: 1,
      due_date: null,
      completed_at: null,
      completed: false,
    },
  ],
};

const renderPage = () =>
  render(
    <HelmetProvider>
      <MemoryRouter>
        <OnboardingTracking />
      </MemoryRouter>
    </HelmetProvider>
  );

describe('OnboardingTracking', () => {
  it('mostra estado vazio quando não há jornada no banco', () => {
    journeys.data = [];

    renderPage();

    expect(screen.getByText(/nenhum onboarding em andamento/i)).toBeInTheDocument();
  });

  it('marca a etapa pela jornada real ao clicar no checkbox', async () => {
    journeys.data = [JORNADA];
    toggleMutate.mockClear();

    renderPage();
    await userEvent.click(screen.getByText('Conta Beta'));
    await userEvent.click(screen.getByRole('checkbox', { name: /acessos enviados/i }));

    expect(toggleMutate).toHaveBeenCalledWith({
      journeyId: 'j1',
      stepId: 'st2',
      completed: true,
    });
  });
});
