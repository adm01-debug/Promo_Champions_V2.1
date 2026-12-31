import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const salespeople = [
  { id: 'v1', name: 'Ana', weight: 1 },
];

vi.mock('@/hooks/useLeadAssignment', () => ({
  useLeadAssignment: () => ({ salespeople, isLoading: false }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        in: () => Promise.resolve({ data: [], error: null }),
      }),
    }),
  },
}));

import { CapacityDashboard } from './CapacityDashboard';

function renderizar() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <CapacityDashboard />
    </QueryClientProvider>
  );
}

describe('CapacityDashboard', () => {
  it('mostra cada vendedor da equipe com os deals abertos e o teto', async () => {
    renderizar();
    expect(await screen.findByText('Ana')).toBeTruthy();
    expect(screen.getByText('0 deals abertos')).toBeTruthy();
    expect(screen.getByText('Cap. 25')).toBeTruthy();
  });
});
