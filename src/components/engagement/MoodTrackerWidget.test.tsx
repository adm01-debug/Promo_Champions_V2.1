import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MoodTrackerWidget } from './MoodTrackerWidget';

const upsert = vi.fn();

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson: { id: 'sp-1' } }),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock('@/integrations/supabase/client', () => {
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
    upsert: (...args: unknown[]) => upsert(...args),
  };
  return { supabase: { from: () => consulta } };
});

function montar() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MoodTrackerWidget />
    </QueryClientProvider>
  );
}

describe('MoodTrackerWidget', () => {
  beforeEach(() => upsert.mockReset());

  it('desfaz a marcação quando a gravação falha e deixa tentar de novo', async () => {
    upsert.mockResolvedValue({ error: { message: 'falhou' } });
    montar();
    const bom = screen.getByRole('radio', { name: 'Humor: Bom' });
    await waitFor(() => expect(bom).not.toBeDisabled());

    fireEvent.click(bom);

    await waitFor(() => expect(upsert).toHaveBeenCalled());
    await waitFor(() => expect(bom).toHaveAttribute('aria-checked', 'false'));
    expect(bom).not.toBeDisabled();
    expect(screen.queryByText(/Volte amanhã/)).not.toBeInTheDocument();
  });
});
