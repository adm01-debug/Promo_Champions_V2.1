import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MoodTrackerWidget } from './MoodTrackerWidget';

const upsert = vi.fn();
const maybeSingle = vi.fn();
let salesperson: { id: string } | null;

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ salesperson }),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock('@/integrations/supabase/client', () => {
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    maybeSingle: () => maybeSingle(),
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
  beforeEach(() => {
    upsert.mockReset();
    maybeSingle.mockReset();
    maybeSingle.mockResolvedValue({ data: null, error: null });
    salesperson = { id: 'sp-1' };
  });

  const botaoBom = () => screen.getByRole('radio', { name: 'Humor: Bom' });
  const registrado = () => screen.queryByText(/Volte amanhã/);

  it('mostra que está verificando, sem dizer que já registrou', () => {
    maybeSingle.mockReturnValue(new Promise(() => {}));
    montar();

    expect(screen.getByRole('status')).toHaveTextContent('Verificando');
    expect(botaoBom()).toBeDisabled();
    expect(registrado()).not.toBeInTheDocument();
  });

  it('sem vendedor, avisa do cadastro e não consulta nem grava', () => {
    salesperson = null;
    montar();

    expect(screen.getByRole('status')).toHaveTextContent('cadastro de vendedor');
    expect(botaoBom()).toBeDisabled();
    expect(registrado()).not.toBeInTheDocument();
    expect(maybeSingle).not.toHaveBeenCalled();
  });

  it('com a consulta falhando, mostra o erro e permite tentar de novo', async () => {
    maybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'falhou' } });
    montar();

    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' });
    expect(botaoBom()).toBeDisabled();
    expect(registrado()).not.toBeInTheDocument();

    fireEvent.click(tentar);

    await waitFor(() => expect(botaoBom()).not.toBeDisabled());
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('com humor já gravado hoje, marca a escolha e confirma o registro', async () => {
    maybeSingle.mockResolvedValue({ data: { mood_value: 4 }, error: null });
    montar();

    await waitFor(() => expect(registrado()).toBeInTheDocument());
    expect(botaoBom()).toHaveAttribute('aria-checked', 'true');
    expect(botaoBom()).toBeDisabled();
  });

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
